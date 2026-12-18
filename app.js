
/* ==========================================
   EN RUTA - APLICACION PRINCIPAL
   VERSION 2.1
   AUTENTICACION + SUPABASE + MODULOS
========================================== */

(() => {
  "use strict";

  const main = document.querySelector("#inicio");
  if (!main) {
    console.error("EN RUTA: No se encontro #inicio");
    return;
  }

  const VERSION = "2.1.0";
  const homeMarkup = main.innerHTML;

  const SECTIONS = {
    rutas: {
      title: "Mis rutas",
      description: "Planifica y conserva tus recorridos."
    },
    vehiculos: {
      title: "Mis vehiculos",
      description: "Administra tus vehiculos y mantenimientos."
    },
    lugares: {
      title: "Lugares utiles",
      description: "Encuentra puntos de apoyo durante tus viajes."
    },
    grupos: {
      title: "Grupos de viaje",
      description: "Organiza viajes y conecta con otros conductores."
    },
    comunicacion: {
      title: "Comunicacion",
      description: "Centro de comunicacion de EN RUTA."
    },
    perfil: {
      title: "Perfil de emergencia",
      description: "Informacion importante para ayudarte ante una emergencia."
    }
  };

  let db = null;
  let currentUser = null;
  let currentSection = "inicio";
  let authReady = false;

  const $ = (selector) => document.querySelector(selector);

  function notify(text) {
    alert(text);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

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

      .auth-card h2 { font-size:23px; margin:0 0 8px; }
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
      .enruta-module textarea:focus {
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

      .enruta-sos h3 { color:#ff647b; }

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

      @media(max-width:360px) {
        .enruta-grid { grid-template-columns:1fr; }
      }
    `;

    document.head.appendChild(style);
  }

  // ==========================================
  // AUTENTICACION
  // ==========================================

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
            <label>Correo electronico</label>
            <input id="loginEmail" type="email"
              autocomplete="email" required
              placeholder="correo@ejemplo.com">

            <label>Contraseña</label>
            <input id="loginPassword" type="password"
              autocomplete="current-password" required
              placeholder="Tu contraseña">

            <button class="auth-primary" type="submit">
              INICIAR SESION
            </button>
          </form>

          <div class="auth-links">
            <button id="showRegister">Crear cuenta</button>
            <button id="showRecovery">Olvide mi contraseña</button>
          </div>
        </div>

        <div id="authRegister" hidden>
          <h2>Crear cuenta</h2>
          <p>Registrate para comenzar tu viaje.</p>

          <form id="registerForm">
            <label>Correo electronico</label>
            <input id="registerEmail" type="email" required>

            <label>Contraseña</label>
            <input id="registerPassword" type="password"
              minlength="8" required
              placeholder="Minimo 8 caracteres">

            <button class="auth-primary" type="submit">
              REGISTRARME
            </button>
          </form>

          <button class="auth-secondary" data-auth-back>
            Volver al inicio
          </button>
        </div>

        <div id="authRecovery" hidden>
          <h2>Recuperar acceso</h2>
          <p>Te enviaremos un enlace de recuperacion.</p>

          <form id="recoveryForm">
            <label>Correo electronico</label>
            <input id="recoveryEmail" type="email" required>

            <button class="auth-primary" type="submit">
              ENVIAR ENLACE
            </button>
          </form>

          <button class="auth-secondary" data-auth-back>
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

    overlay.querySelectorAll("[data-auth-back]").forEach(button => {
      button.onclick = () => authView("login");
    });

    $("#loginForm").onsubmit = async event => {
      event.preventDefault();

      const email = $("#loginEmail").value.trim();
      const password = $("#loginPassword").value;

      await authAction(async () => {
        const { error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      });
    };

    $("#registerForm").onsubmit = async event => {
      event.preventDefault();

      const email = $("#registerEmail").value.trim();
      const password = $("#registerPassword").value;

      await authAction(async () => {
        const { data, error } = await db.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: location.origin
          }
        });

        if (error) throw error;

        if (!data.session) {
          notify("Cuenta creada. Revisa tu correo y confirma tu direccion.");
        } else {
          notify("Cuenta creada correctamente.");
        }
      });
    };

    $("#recoveryForm").onsubmit = async event => {
      event.preventDefault();

      const email = $("#recoveryEmail").value.trim();

      await authAction(async () => {
        const { error } = await db.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin
        });

        if (error) throw error;

        notify("Si el correo esta registrado, recibiras un enlace.");
        authView("login");
      });
    };
  }

  async function authAction(action) {
    const errorBox = $("#authError");
    errorBox.textContent = "";

    try {
      await action();
    } catch (error) {
      console.error("EN RUTA Auth:", error);
      errorBox.textContent = error.message ||
        "No se pudo completar la operacion.";
    }
  }

  function showAuth() {
    const auth = $("#enrutaAuth");
    if (auth) auth.style.display = "flex";
  }

  function hideAuth() {
    const auth = $("#enrutaAuth");
    if (auth) auth.style.display = "none";
  }

  // ==========================================
  // USUARIO Y NAVEGACION
  // ==========================================

  function updateNav(section) {
    document.querySelectorAll(".nav-item").forEach(item => {
      const active = item.getAttribute("href") === "#inicio"
        ? section === "inicio"
        : item.dataset.section === section;

      item.classList.toggle("active", active);
    });
  }

  function addUserBar() {
    const container = main.querySelector(".container");
    if (!container || !currentUser) return;

    const old = $("#enrutaUserBar");
    if (old) old.remove();

    const bar = document.createElement("div");
    bar.id = "enrutaUserBar";
    bar.className = "user-bar";

    bar.innerHTML = `
      <div>
        <strong>CONDUCTOR EN RUTA</strong>
        <small>${escapeHTML(currentUser.email)}</small>
      </div>
      <button class="logout-button" id="logoutButton">
        SALIR
      </button>
    `;

    container.insertBefore(bar, container.firstChild);
  }

  function goHome() {
    main.innerHTML = homeMarkup;

    currentSection = "inicio";
    updateNav("inicio");

    if (currentUser) addUserBar();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==========================================
  // MIS RUTAS
  // Tabla: route_plans
  // ==========================================

  async function loadRoutes() {
    const list = $("#routeList");
    if (!list) return;

    list.innerHTML =
      '<div class="enruta-empty">Cargando recorridos...</div>';

    const { data, error } = await db
      .from("route_plans")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error rutas:", error);
      list.innerHTML = `
        <div class="enruta-empty">
          No fue posible cargar los recorridos.<br>
          ${escapeHTML(error.message)}
        </div>
      `;
      return;
    }

    if (!data || data.length === 0) {
      list.innerHTML = `
        <div class="enruta-empty">
          Todavia no tienes recorridos guardados.<br>
          ¡Crea tu primera ruta!
        </div>
      `;
      return;
    }

    list.innerHTML = data.map(route => `
      <article class="enruta-card">
        <h3>${escapeHTML(route.title)}</h3>

        <p>
          <strong>Origen:</strong>
          ${escapeHTML(route.origin)}<br>

          <strong>Destino:</strong>
          ${escapeHTML(route.destination)}<br>

          <strong>Distancia:</strong>
          ${route.distance_km ?? "No indicada"} km<br>

          <strong>Tiempo:</strong>
          ${route.estimated_minutes ?? "No indicado"} minutos
        </p>

        ${route.notes
          ? `<p>${escapeHTML(route.notes)}</p>`
          : ""}

        <button class="enruta-delete"
          data-delete-route="${escapeHTML(route.id)}">
          ELIMINAR RECORRIDO
        </button>
      </article>
    `).join("");
  }

  function openRoutes() {
    main.innerHTML = `
      <div class="container">
        <section class="enruta-module">

          <button class="back-button" id="backHome">
            ← VOLVER AL INICIO
          </button>

          <p class="eyebrow">CENTRO DE CONTROL · EN RUTA</p>

          <h1 class="module-title">Mis rutas</h1>

          <p class="module-description">
            Organiza tus recorridos y conserva tu historial de viajes.
          </p>

          <form class="enruta-form" id="routeForm">

            <h2>Nuevo recorrido</h2>

            <label>Nombre del recorrido</label>
            <input id="routeTitle" required
              placeholder="Ej. Iquique a Santiago">

            <label>Origen</label>
            <input id="routeOrigin" required
              placeholder="Ciudad de origen">

            <label>Destino</label>
            <input id="routeDestination" required
              placeholder="Ciudad de destino">

            <label>Distancia aproximada (km)</label>
            <input id="routeDistance" type="number"
              min="0" step="0.1" placeholder="Ej. 1800">

            <label>Tiempo estimado (minutos)</label>
            <input id="routeMinutes" type="number"
              min="0" step="1" placeholder="Ej. 1200">

            <label>Notas del viaje</label>
            <textarea id="routeNotes" rows="3"
              placeholder="Paradas y observaciones..."></textarea>

            <button class="enruta-primary" type="submit">
              GUARDAR RECORRIDO
            </button>
          </form>

          <h2 class="section-title">
            MIS RECORRIDOS GUARDADOS
          </h2>

          <div id="routeList"></div>
        </section>
      </div>
    `;

    $("#backHome").onclick = goHome;

    $("#routeForm").onsubmit = async event => {
      event.preventDefault();

      const button = event.submitter;
      button.disabled = true;
      button.textContent = "GUARDANDO...";

      const distance = $("#routeDistance").value;
      const minutes = $("#routeMinutes").value;

      const payload = {
        user_id: currentUser.id,
        title: $("#routeTitle").value.trim(),
        origin: $("#routeOrigin").value.trim(),
        destination: $("#routeDestination").value.trim(),
        distance_km: distance === "" ? null : Number(distance),
        estimated_minutes: minutes === "" ? null : Number(minutes),
        notes: $("#routeNotes").value.trim()
      };

      try {
        const { error } = await db
          .from("route_plans")
          .insert(payload);

        if (error) throw error;

        notify("¡Recorrido guardado correctamente!");
        event.target.reset();
        await loadRoutes();

      } catch (error) {
        console.error(error);
        notify("No se pudo guardar: " + error.message);
      } finally {
        button.disabled = false;
        button.textContent = "GUARDAR RECORRIDO";
      }
    };

    loadRoutes();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteRoute(id) {
    if (!confirm("¿Quieres eliminar este recorrido?")) return;

    const { error } = await db
      .from("route_plans")
      .delete()
      .eq("id", id)
      .eq("user_id", currentUser.id);

    if (error) {
      notify("No se pudo eliminar: " + error.message);
      return;
    }

    notify("Recorrido eliminado.");
    await loadRoutes();
  }

  // ==========================================
  // MODULOS PRINCIPALES
  // ==========================================

  function modulePlaceholder(section) {
    const info = SECTIONS[section];

    const descriptions = {
      vehiculos: `
        <div class="enruta-grid">
          <button>
            <strong>🚘 MIS VEHICULOS</strong>
            <small>Registro de automoviles y motocicletas</small>
          </button>
          <button>
            <strong>🔧 MANTENIMIENTO</strong>
            <small>Historial de servicios y kilometraje</small>
          </button>
        </div>
      `,
      lugares: `
        <div class="enruta-grid">
          <b
