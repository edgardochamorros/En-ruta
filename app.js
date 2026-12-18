
// ================================================
// EN RUTA 3.0
// APLICACION PRINCIPAL
// SUPABASE + AUTENTICACION + MODULOS
// ================================================

(() => {
  "use strict";

  if (window.__ENRUTA_APP_STARTED__) return;
  window.__ENRUTA_APP_STARTED__ = true;

  const VERSION = "3.0.0";
  const main = document.querySelector("#inicio");

  if (!main) {
    console.error("EN RUTA: No se encontro #inicio");
    return;
  }

  const originalHome = main.innerHTML;

  // ================================================
  // CONFIGURACION
  // ================================================

  const MODULES = {
    rutas: {
      title: "Mis rutas",
      description: "Planifica y conserva tus recorridos."
    },
    vehiculos: {
      title: "Mis vehículos",
      description: "Administra tus vehículos y mantenimientos."
    },
    lugares: {
      title: "Lugares útiles",
      description: "Encuentra servicios y puntos de apoyo."
    },
    grupos: {
      title: "Grupos de viaje",
      description: "Organiza viajes con otros conductores."
    },
    comunicacion: {
      title: "Comunicación",
      description: "Centro de comunicación de EN RUTA."
    },
    perfil: {
      title: "Perfil de emergencia",
      description: "Información importante para una emergencia."
    }
  };

  const STORAGE = {
    vehicles: "enruta_vehicles_v3",
    groups: "enruta_groups_v3",
    messages: "enruta_messages_v3",
    profile: "enruta_emergency_profile_v3",
    places: "enruta_places_v3"
  };

  let db = null;
  let currentUser = null;
  let currentSection = "inicio";
  let authSubscription = null;

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  // ================================================
  // UTILIDADES
  // ================================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function notify(message) {
    alert(message);
  }

  function getLocal(key, fallback = []) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error("EN RUTA: Error leyendo almacenamiento", error);
      return fallback;
    }
  }

  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("EN RUTA: Error guardando", error);
      notify("No se pudo guardar. Comprueba el espacio disponible.");
      return false;
    }
  }

  function makeId() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function dateText(value) {
    if (!value) return "Sin fecha";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Sin fecha";
    return date.toLocaleDateString("es-CL");
  }

  function localOnlyNotice() {
    return `
      <div class="enruta-status">
        <strong>Almacenamiento local</strong><br>
        Estos datos se guardan en este dispositivo.
        Todavía no están sincronizados con Supabase.
      </div>
    `;
  }

  function requireUser() {
    if (!currentUser) {
      showAuth();
      return false;
    }
    return true;
  }

  function setButtonLoading(button, loading, text) {
    if (!button) return;
    button.disabled = loading;
    button.textContent = loading ? "PROCESANDO..." : text;
  }

  // ================================================
  // ESTILOS ADICIONALES
  // ================================================

  function addStyles() {
    if ($("#enrutaExtraStyles")) return;

    const style = document.createElement("style");
    style.id = "enrutaExtraStyles";

    style.textContent = `
      .auth-overlay {
        position:fixed;
        inset:0;
        z-index:9999;
        background:rgba(3,9,20,.98);
        display:flex;
        align-items:center;
        justify-content:center;
        padding:18px;
        overflow:auto;
      }

      .auth-card {
        width:100%;
        max-width:420px;
        padding:26px 22px;
        border:1px solid rgba(0,217,255,.4);
        border-radius:23px;
        background:linear-gradient(145deg,#10243c,#07111f);
        box-shadow:0 0 45px rgba(0,217,255,.12);
      }

      .auth-logo {
        text-align:center;
        color:#00d9ff;
        font-size:34px;
        font-weight:900;
        letter-spacing:4px;
        margin-bottom:5px;
      }

      .auth-subtitle {
        text-align:center;
        color:#91a7c2;
        font-size:10px;
        letter-spacing:2px;
        margin-bottom:28px;
      }

      .auth-card h2 {
        font-size:23px;
        margin:0 0 8px;
      }

      .auth-card p {
        color:#91a7c2;
        font-size:12px;
        line-height:1.6;
      }

      .auth-card label,
      .enruta-module label {
        display:block;
        color:#b9cee4;
        font-size:12px;
        margin:15px 0 7px;
      }

      .auth-card input,
      .enruta-module input,
      .enruta-module textarea,
      .enruta-module select {
        width:100%;
        box-sizing:border-box;
        padding:13px;
        color:white;
        background:#071322;
        border:1px solid rgba(0,217,255,.24);
        border-radius:11px;
        outline:none;
      }

      .auth-card input:focus,
      .enruta-module input:focus,
      .enruta-module textarea:focus,
      .enruta-module select:focus {
        border-color:#00d9ff;
      }

      .auth-primary,
      .enruta-primary {
        width:100%;
        padding:14px;
        margin-top:18px;
        border:0;
        border-radius:11px;
        background:linear-gradient(100deg,#00d9ff,#087bff);
        color:#06111d;
        font-weight:900;
        cursor:pointer;
      }

      .auth-primary:disabled,
      .enruta-primary:disabled {
        opacity:.5;
        cursor:wait;
      }

      .auth-secondary,
      .back-button {
        width:100%;
        margin-top:12px;
        padding:11px;
        background:transparent;
        color:#00d9ff;
        border:1px solid rgba(0,217,255,.25);
        border-radius:10px;
        cursor:pointer;
      }

      .auth-error {
        color:#ff7488 !important;
        min-height:20px;
        margin-top:12px;
      }

      .auth-links {
        display:flex;
        justify-content:space-between;
        gap:10px;
        margin-top:18px;
      }

      .auth-links button {
        background:none;
        border:0;
        color:#00d9ff;
        font-size:12px;
        cursor:pointer;
      }

      .user-bar {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        margin:12px 0;
        padding:12px;
        background:#10243b;
        border:1px solid rgba(0,217,255,.2);
        border-radius:12px;
        overflow:hidden;
      }

      .user-bar small {
        display:block;
        color:#91a7c2;
        margin-top:4px;
        overflow-wrap:anywhere;
      }

      .logout-button {
        border:1px solid #ff536a;
        border-radius:9px;
        padding:9px;
        background:#30101b;
        color:white;
        font-size:11px;
        cursor:pointer;
      }

      .enruta-module {
        padding:22px 2px;
      }

      .enruta-module .module-title {
        font-size:clamp(30px,8vw,44px);
        margin:12px 0;
        color:white;
      }

      .enruta-module .module-description {
        color:#91a7c2;
        font-size:13px;
        line-height:1.7;
      }

      .enruta-form {
        margin-top:20px;
        padding:18px;
        background:#0c1729;
        border:1px solid rgba(0,217,255,.25);
        border-radius:16px;
      }

      .enruta-form h2 {
        font-size:19px;
        color:#00d9ff;
      }

      .enruta-card {
        margin-top:12px;
        padding:16px;
        background:#10243b;
        border:1px solid rgba(0,217,255,.2);
        border-radius:14px;
        overflow-wrap:anywhere;
      }

      .enruta-card h3 {
        margin:0 0 10px;
        color:#00d9ff;
      }

      .enruta-card p {
        color:#b7c9dc;
        font-size:12px;
        line-height:1.7;
      }

      .enruta-delete {
        padding:10px 13px;
        color:white;
        background:#761c30;
        border:1px solid #ff536a;
        border-radius:8px;
        cursor:pointer;
      }

      .enruta-empty {
        padding:20px;
        text-align:center;
        color:#91a7c2;
        background:#0c1729;
        border-radius:14px;
        margin-top:18px;
        line-height:1.7;
      }

      .enruta-status {
        margin-top:15px;
        padding:13px;
        background:#10243b;
        border:1px solid rgba(0,217,255,.2);
        border-radius:12px;
        color:#91a7c2;
        font-size:12px;
        line-height:1.7;
      }

      .enruta-sos {
        border-color:#ff536a;
        background:linear-gradient(145deg,#35101b,#180b14);
      }

      .enruta-sos h3 {
        color:#ff647b;
      }

      .enruta-sos a {
        display:inline-block;
        margin:5px;
        padding:10px;
        color:white;
        background:#761c30;
        border-radius:8px;
        text-decoration:none;
      }

      .enruta-grid {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:10px;
        margin-top:18px;
      }

      .enruta-grid button {
        min-height:105px;
        padding:15px 8px;
        background:#10243b;
        border:1px solid rgba(0,217,255,.25);
        border-radius:14px;
        color:white;
        cursor:pointer;
      }

      .enruta-grid strong {
        display:block;
        color:#00d9ff;
        margin-bottom:8px;
      }

      .enruta-grid small {
        color:#91a7c2;
        font-size:11px;
      }

      .enruta-muted {
        color:#91a7c2;
        font-size:11px;
      }

      .enruta-actions {
        display:flex;
        flex-wrap:wrap;
        gap:8px;
        margin-top:12px;
      }

      .enruta-actions button {
        flex:1;
        min-width:110px;
      }

      .enruta-secondary {
        padding:11px;
        background:#10243b;
        color:#00d9ff;
        border:1px solid rgba(0,217,255,.3);
        border-radius:9px;
      }

      .enruta-tag {
        display:inline-block;
        padding:5px 9px;
        border-radius:20px;
        color:#00d9ff;
        background:#092b40;
        font-size:10px;
        margin-bottom:8px;
      }

      .enruta-message {
        padding:12px;
        margin-top:10px;
        border-radius:12px;
        background:#10243b;
        border-left:3px solid #00d9ff;
      }

      .enruta-message small {
        color:#91a7c2;
      }

      .enruta-danger {
        border-color:#ff536a !important;
      }

      @media(max-width:360px) {
        .enruta-grid {
          grid-template-columns:1fr;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // ================================================
  // SUPABASE
  // ================================================

  function findDatabase() {
    return window.ENRUTA_DB ||
      window.RUTA360_DB ||
      window.supabaseClient ||
      window.supabase ||
      null;
  }

  function checkDatabase() {
    db = findDatabase();

    if (!db || !db.auth || typeof db.from !== "function") {
      console.error(
        "EN RUTA: No se encontró una conexión Supabase válida. Revisa supabase.js."
      );
      return false;
    }

    return true;
  }

  // ================================================
  // AUTENTICACION
  // ================================================

  function createAuth() {
    if ($("#enrutaAuth")) return;

    const overlay = document.createElement("div");
    overlay.id = "enrutaAuth";
    overlay.className = "auth-overlay";

    overlay.innerHTML = `
      <div class="auth-card">
        <div class="auth-logo">EN RUTA</div>

        <div class="auth-subtitle">
          CONDUCE · CONECTA · PROTEGE
        </div>

        <div id="authLogin">
          <h2>Bienvenido, conductor</h2>
          <p>Ingresa a tu espacio personal.</p>

          <form id="loginForm">
            <label>Correo electrónico</label>
            <input id="loginEmail" type="email"
              autocomplete="email" required
              placeholder="correo@ejemplo.com">

            <label>Contraseña</label>
            <input id="loginPassword" type="password"
              autocomplete="current-password" required
              placeholder="Tu contraseña">

            <button class="auth-primary" type="submit">
              INICIAR SESIÓN
            </button>
          </form>

          <div class="auth-links">
            <button id="showRegister" type="button">
              Crear cuenta
            </button>
            <button id="showRecovery" type="button">
              Olvidé mi contraseña
            </button>
          </div>
        </div>

        <div id="authRegister" hidden>
          <h2>Crear cuenta</h2>
          <p>Regístrate para comenzar tu viaje.</p>

          <form id="registerForm">
            <label>Correo electrónico</label>
            <input id="registerEmail" type="email" required>

            <label>Contraseña</label>
            <input id="registerPassword" type="password"
              minlength="8" required
              placeholder="Mínimo 8 caracteres">

            <button class="auth-primary" type="submit">
              REGISTRARME
            </button>
          </form>

          <button class="auth-secondary" data-auth-back type="button">
            Volver al inicio
          </button>
        </div>

        <div id="authRecovery" hidden>
          <h2>Recuperar acceso</h2>
          <p>Te enviaremos un enlace de recuperación.</p>

          <form id="recoveryForm">
            <label>Correo electrónico</label>
            <input id="recoveryEmail" type="email" required>

            <button class="auth-primary" type="submit">
              ENVIAR ENLACE
            </button>
          </form>

          <button class="auth-secondary" data-auth-back type="button">
            Volver al inicio
          </button>
        </div>

        <p class="auth-error" id="authError"></p>
      </div>
    `;

    document.body.appendChild(overlay);

    function authView(view) {
      ["Login", "Register", "Recovery"].forEach(name => {
        const element = $("#auth" + name);
        element.hidden = name.toLowerCase() !== view;
      });
      $("#authError").textContent = "";
    }

    $("#showRegister").onclick = () => authView("register");
    $("#showRecovery").onclick = () => authView("recovery");

    $$("[data-auth-back]", overlay).forEach(button => {
      button.onclick = () => authView("login");
    });

    $("#loginForm").onsubmit = async event => {
      event.preventDefault();

      if (!checkDatabase()) {
        $("#authError").textContent =
          "No se pudo conectar con Supabase. Revisa supabase.js.";
        return;
      }

      const button = event.submitter;
      setButtonLoading(button, true, "INICIAR SESIÓN");

      try {
        const { error } = await db.auth.signInWithPassword({
          email: $("#loginEmail").value.trim(),
          password: $("#loginPassword").value
        });

        if (error) throw error;
      } catch (error) {
        $("#authError").textContent =
          error.message || "No se pudo iniciar sesión.";
      } finally {
        setButtonLoading(button, false, "INICIAR SESIÓN");
      }
    };

    $("#registerForm").onsubmit = async event => {
      event.preventDefault();

      if (!checkDatabase()) return;

      const button = event.submitter;
      setButtonLoading(button, true, "REGISTRARME");

      try {
        const { data, error } = await db.auth.signUp({
          email: $("#registerEmail").value.trim(),
          password: $("#registerPassword").value,
          options: {
            emailRedirectTo: location.origin
          }
        });

        if (error) throw error;

        if (!data.session) {
          notify("Cuenta creada. Revisa tu correo y confirma tu dirección.");
        } else {
          notify("Cuenta creada correctamente.");
        }
      } catch (error) {
        $("#authError").textContent =
          error.message || "No se pudo crear la cuenta.";
      } finally {
        setButtonLoading(button, false, "REGISTRARME");
      }
    };

    $("#recoveryForm").onsubmit = async event => {
      event.preventDefault();

      if (!checkDatabase()) return;

      const button = event.submitter;
      setButtonLoading(button, true, "ENVIAR ENLACE");

      try {
        const { error } = await db.auth.resetPasswordForEmail(
          $("#recoveryEmail").value.trim(),
          { redirectTo: location.origin }
        );

        if (error) throw error;

        notify("Si el correo está registrado, recibirás un enlace.");
        authView("login");
      } catch (error) {
        $("#authError").textContent =
          error.message || "No se pudo enviar el enlace.";
      } finally {
        setButtonLoading(button, false, "ENVIAR ENLACE");
      }
    };
  }

  function showAuth() {
    const auth = $("#enrutaAuth");
    if (auth) auth.style.display = "flex";
  }

  function hideAuth() {
    const auth = $("#enrutaAuth");
    if (auth) auth.style.display = "none";
  }

  async function initializeAuth() {
    createAuth();

    if (!checkDatabase()) {
      showAuth();
      $("#authError").textContent =
        "No se encontró Supabase. Comprueba la configuración de supabase.js.";
      return;
    }

    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;

      currentUser = data.session?.user || null;

      if (currentUser) {
        hideAuth();
        addUserBar();
      } else {
        showAuth();
      }

      if (authSubscription) {
        authSubscription.unsubscribe();
      }

      const result = db.auth.onAuthStateChange(
        (_event, session) => {
          currentUser = session?.user || null;

          if (currentUser) {
            hideAuth();
            addUserBar();
          } else {
            showAuth();
            removeUserBar();
            goHome();
          }
        }
      );

      authSubscription = result.data?.subscription || null;

    } catch (error) {
      console.error("EN RUTA Auth:", error);
      showAuth();
      $("#authError").textContent =
        "No se pudo comprobar tu sesión. " + error.message;
    }
  }

  // ================================================
  // USUARIO Y NAVEGACION
  // ================================================

  function addUserBar() {
    const container = main.querySelector(".container");
    if (!container || !currentUser) return;

    removeUserBar();

    const bar = document.createElement("div");
    bar.id = "enrutaUserBar";
    bar.className = "user-bar";

    bar.innerHTML = `
      <div>
        <strong>CONDUCTOR EN RUTA</strong>
        <small>${escapeHTML(currentUser.email)}</small>
      </div>
      <button class="logout-button" id="logoutButton" type="button">
        SALIR
      </button>
    `;

    container.insertBefore(bar, container.firstChild);
  }

  function removeUserBar() {
    const old = $("#enrutaUserBar");
    if (old) old.remove();
  }

  function updateNav(section) {
    $$(".nav-item").forEach(item => {
      const active = item.getAttribute("href") === "#inicio"
        ? section === "inicio"
        : item.dataset.section === section;

      item.classList.toggle("active", active);
    });
  }

  function goHome() {
    main.innerHTML = originalHome;
    currentSection = "inicio";
    updateNav("inicio");

    if (current
