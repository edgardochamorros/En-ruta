
// =====================================================
// EN RUTA 3.0.1
// APLICACION PRINCIPAL RECONSTRUIDA
// PARTE 1 DE 3
// =====================================================

(() => {
  "use strict";

  if (window.__ENRUTA_APP_STARTED__) return;
  window.__ENRUTA_APP_STARTED__ = true;

  const VERSION = "3.0.1";
  const main = document.querySelector("#inicio");

  if (!main) {
    console.error("EN RUTA: No se encontró #inicio");
    return;
  }

  const originalHome = main.innerHTML;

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
    routes: "enruta_routes_v3",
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
  let currentGroupId = null;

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
      console.error("EN RUTA almacenamiento:", error);
      return fallback;
    }
  }

  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("EN RUTA guardado:", error);
      notify("No se pudo guardar. Comprueba el espacio disponible.");
      return false;
    }
  }

  function makeId() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) +
        Math.random().toString(36).slice(2);
  }

  function dateText(value) {
    if (!value) return "Sin fecha";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Sin fecha";
    return date.toLocaleDateString("es-CL");
  }

  function requireUser() {
    if (!currentUser) {
      showAuth();
      notify("Inicia sesión para utilizar esta función.");
      return false;
    }
    return true;
  }

  function setButtonLoading(button, loading, text) {
    if (!button) return;
    button.disabled = loading;
    button.textContent = loading ? "PROCESANDO..." : text;
  }

  function localOnlyNotice() {
    return `
      <div class="enruta-status">
        <strong>Almacenamiento local</strong><br>
        Los datos de este módulo se guardan en este dispositivo.
        No están sincronizados con otros usuarios.
      </div>
    `;
  }

  // ================================================
  // ESTILOS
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
        cursor:pointer;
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

      .enruta-module textarea {
        min-height:90px;
        resize:vertical;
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
  // CONEXIÓN SUPABASE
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
        "EN RUTA: No se encontró Supabase. Revisa supabase.js."
      );
      return false;
    }

    return true;
  }

  // ================================================
  // INTERFAZ DE AUTENTICACIÓN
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
          options: { emailRedirectTo: location.origin }
        });

        if (error) throw error;

        notify(data.session
          ? "Cuenta creada correctamente."
          : "Cuenta creada. Revisa tu correo y confirma tu dirección.");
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
        "No se encontró Supabase. Comprueba supabase.js.";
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

      if (authSubscription) authSubscription.unsubscribe();

      const result = db.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;

        if (currentUser) {
          hideAuth();
          addUserBar();
        } else {
          showAuth();
          removeUserBar();
          goHome();
        }
      });

      authSubscription = result.data?.subscription || null;

    } catch (error) {
      console.error("EN RUTA Auth:", error);
      showAuth();
      $("#authError").textContent =
        "No se pudo comprobar tu sesión. " + error.message;
    }
  }

  // La continuación está en la PARTE 2.
        
  // ================================================
  // USUARIO Y NAVEGACIÓN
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
    $("#enrutaUserBar")?.remove();
  }

  function updateNav(section) {
    $$(".nav-item").forEach(item => {
      const href = item.getAttribute("href");
      const active = href === "#inicio"
        ? section === "inicio"
        : item.dataset.section === section;

      item.classList.toggle("active", active);
    });
  }

  function goHome() {
    main.innerHTML = originalHome;
    currentSection = "inicio";
    updateNav("inicio");

    if (currentUser) addUserBar();
  }

  function openSection(section) {
    if (section === "inicio") {
      goHome();
      return;
    }

    if (!MODULES[section]) return;
    if (!requireUser()) return;

    currentSection = section;
    updateNav(section);

    const renderers = {
      rutas: renderRoutes,
      vehiculos: renderVehicles,
      lugares: renderPlaces,
      grupos: renderGroups,
      comunicacion: renderCommunication,
      perfil: renderProfile
    };

    renderers[section]();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function moduleShell(section, content) {
    const module = MODULES[section];

    main.innerHTML = `
      <section class="enruta-module">
        <button class="back-button" data-action="home" type="button">
          ← VOLVER AL INICIO
        </button>

        <div class="enruta-tag">EN RUTA · ${VERSION}</div>
        <h1 class="module-title">${module.title}</h1>
        <p class="module-description">
          ${module.description}
        </p>

        ${content}
      </section>
    `;

    addUserBar();
  }

  function emptyMessage(message) {
    return `<div class="enruta-empty">${escapeHTML(message)}</div>`;
  }

  function deleteButton(type, id) {
    return `
      <button class="enruta-delete"
        data-action="delete"
        data-type="${escapeHTML(type)}"
        data-id="${escapeHTML(id)}"
        type="button">
        ELIMINAR
      </button>
    `;
  }

  // ================================================
  // MÓDULO: RUTAS
  // ================================================

  function renderRoutes() {
    const routes = getLocal(STORAGE.routes, []);

    const cards = routes.map(route => `
      <article class="enruta-card">
        <h3>${escapeHTML(route.name)}</h3>
        <p>
          <strong>Origen:</strong> ${escapeHTML(route.origin)}<br>
          <strong>Destino:</strong> ${escapeHTML(route.destination)}<br>
          <strong>Distancia:</strong> ${escapeHTML(route.distance || "No indicada")}<br>
          <strong>Fecha:</strong> ${dateText(route.date)}
        </p>
        <p>${escapeHTML(route.notes || "")}</p>
        ${deleteButton("route", route.id)}
      </article>
    `).join("");

    moduleShell("rutas", `
      <form class="enruta-form" id="routeForm">
        <h2>Guardar recorrido</h2>

        <label>Nombre de la ruta</label>
        <input name="name" required placeholder="Ej. Iquique a Santiago">

        <label>Ciudad de origen</label>
        <input name="origin" required placeholder="Origen">

        <label>Ciudad de destino</label>
        <input name="destination" required placeholder="Destino">

        <label>Distancia aproximada</label>
        <input name="distance" placeholder="Ej. 1.800 km">

        <label>Fecha del viaje</label>
        <input name="date" type="date">

        <label>Notas y paradas</label>
        <textarea name="notes" placeholder="Peajes, combustible, descansos..."></textarea>

        <button class="enruta-primary" type="submit">
          GUARDAR RUTA
        </button>
      </form>

      <h2>Mis recorridos</h2>
      ${cards || emptyMessage("Todavía no tienes rutas guardadas.")}
      ${localOnlyNotice()}
    `);
  }

  // ================================================
  // MÓDULO: VEHÍCULOS Y MANTENIMIENTO
  // ================================================

  function renderVehicles() {
    const vehicles = getLocal(STORAGE.vehicles, []);

    const cards = vehicles.map(vehicle => `
      <article class="enruta-card">
        <h3>${escapeHTML(vehicle.name)}</h3>
        <p>
          <strong>Tipo:</strong> ${escapeHTML(vehicle.type)}<br>
          <strong>Marca:</strong> ${escapeHTML(vehicle.brand)}<br>
          <strong>Modelo:</strong> ${escapeHTML(vehicle.model)}<br>
          <strong>Patente:</strong> ${escapeHTML(vehicle.plate)}<br>
          <strong>Kilometraje:</strong> ${escapeHTML(vehicle.km || "No indicado")}
        </p>
        <div class="enruta-message">
          <strong>Mantenimiento</strong>
          <p>${escapeHTML(vehicle.maintenance || "Sin registros")}</p>
        </div>
        ${deleteButton("vehicle", vehicle.id)}
      </article>
    `).join("");

    moduleShell("vehiculos", `
      <form class="enruta-form" id="vehicleForm">
        <h2>Registrar vehículo</h2>

        <label>Nombre identificador</label>
        <input name="name" required placeholder="Mi vehículo">

        <label>Tipo de vehículo</label>
        <select name="type" required>
          <option value="">Seleccionar</option>
          <option>Motocicleta</option>
          <option>Automóvil</option>
          <option>Camioneta</option>
          <option>Camión</option>
          <option>Otro</option>
        </select>

        <label>Marca</label>
        <input name="brand" placeholder="Marca">

        <label>Modelo</label>
        <input name="model" placeholder="Modelo">

        <label>Patente</label>
        <input name="plate" placeholder="Patente">

        <label>Kilometraje actual</label>
        <input name="km" type="number" min="0" placeholder="Kilómetros">

        <label>Registro de mantenimiento</label>
        <textarea name="maintenance"
          placeholder="Aceite, filtros, neumáticos, frenos..."></textarea>

        <button class="enruta-primary" type="submit">
          GUARDAR VEHÍCULO
        </button>
      </form>

      <h2>Mis vehículos</h2>
      ${cards || emptyMessage("Todavía no has registrado vehículos.")}
      ${localOnlyNotice()}
    `);
  }

  // ================================================
  // MÓDULO: LUGARES ÚTILES
  // ================================================

  function renderPlaces() {
    const places = getLocal(STORAGE.places, []);

    const cards = places.map(place => `
      <article class="enruta-card">
        <h3>${escapeHTML(place.name)}</h3>
        <p>
          <strong>Tipo:</strong> ${escapeHTML(place.type)}<br>
          <strong>Ubicación:</strong> ${escapeHTML(place.location)}<br>
          <strong>Teléfono:</strong> ${escapeHTML(place.phone || "No indicado")}
        </p>
        <p>${escapeHTML(place.notes || "")}</p>
        ${deleteButton("place", place.id)}
      </article>
    `).join("");

    moduleShell("lugares", `
      <div class="enruta-card">
        <h3>Buscar servicios cercanos</h3>
        <p>
          Puedes abrir el mapa para localizar estaciones de servicio,
          hospitales, talleres y otros puntos de apoyo.
        </p>
        <a class="enruta-secondary"
          href="https://www.google.com/maps/search/estaciones+de+servicio/"
          target="_blank" rel="noopener">
          VER ESTACIONES EN MAPS
        </a>
        <a class="enruta-secondary"
          href="https://www.google.com/maps/search/hospitales/"
          target="_blank" rel="noopener">
          VER HOSPITALES
        </a>
        <a class="enruta-secondary"
          href="https://www.google.com/maps/search/talleres+mecanicos/"
          target="_blank" rel="noopener">
          VER TALLERES
        </a>
      </div>

      <form class="enruta-form" id="placeForm">
        <h2>Guardar lugar útil</h2>

        <label>Nombre del lugar</label>
        <input name="name" required placeholder="Nombre">

        <label>Tipo de servicio</label>
        <select name="type">
          <option>Estación de servicio</option>
          <option>Hospital</option>
          <option>Taller mecánico</option>
          <option>Carabineros</option>
          <option>Descanso</option>
          <option>Otro</option>
        </select>

        <label>Ubicación o dirección</label>
        <input name="location" required placeholder="Dirección">

        <label>Teléfono</label>
        <input name="phone" type="tel" placeholder="Teléfono">

        <label>Información adicional</label>
        <textarea name="notes"></textarea>

        <button class="enruta-primary" type="submit">
          GUARDAR LUGAR
        </button>
      </form>

      <h2>Mis lugares guardados</h2>
      ${cards || emptyMessage("No tienes lugares guardados.")}
      ${localOnlyNotice()}
    `);
  }

  // La PARTE 3 continúa con grupos, comunicación,
  // perfil de emergencia, eventos e inicialización.

  // ================================================
  // MÓDULO: GRUPOS DE VIAJE
  // ================================================

  function renderGroups() {
    const groups = getLocal(STORAGE.groups, []);

    const cards = groups.map(group => `
      <article class="enruta-card">
        <h3>${escapeHTML(group.name)}</h3>
        <span class="enruta-tag">GRUPO DE VIAJE</span>
        <p>
          <strong>Destino:</strong> ${escapeHTML(group.destination)}<br>
          <strong>Salida:</strong> ${escapeHTML(group.date || "Por definir")}<br>
          <strong>Organizador:</strong> ${escapeHTML(group.owner)}
        </p>
        <p>
          <strong>Código:</strong>
          <span>${escapeHTML(group.code)}</span>
        </p>
        ${deleteButton("group", group.id)}
      </article>
    `).join("");

    moduleShell("grupos", `
      <form class="enruta-form" id="groupForm">
        <h2>Crear grupo de viaje</h2>

        <label>Nombre del grupo</label>
        <input name="name" required placeholder="Ej. Viajeros del norte">

        <label>Destino</label>
        <input name="destination" required placeholder="Destino del viaje">

        <label>Fecha de salida</label>
        <input name="date" type="date">

        <button class="enruta-primary" type="submit">
          CREAR GRUPO
        </button>
      </form>

      <h2>Mis grupos</h2>
      ${cards || emptyMessage("Todavía no has creado grupos.")}
      ${localOnlyNotice()}
    `);
  }

  // ================================================
  // MÓDULO: COMUNICACIÓN
  // ================================================

  function renderCommunication() {
    const messages = getLocal(STORAGE.messages, []);

    const cards = messages.map(message => `
      <article class="enruta-message">
        <strong>${escapeHTML(message.title)}</strong>
        <p>${escapeHTML(message.text)}</p>
        <small>
          ${escapeHTML(message.author)} · ${dateText(message.date)}
        </small>
        ${deleteButton("message", message.id)}
      </article>
    `).join("");

    moduleShell("comunicacion", `
      <div class="enruta-card">
        <h3>Centro de comunicación</h3>
        <p>
          Espacio para guardar avisos y mensajes de tus viajes.
          Esta versión no transmite mensajes en tiempo real
          ni funciona como radio VHF.
        </p>
      </div>

      <form class="enruta-form" id="messageForm">
        <h2>Nuevo mensaje</h2>

        <label>Título</label>
        <input name="title" required placeholder="Aviso de viaje">

        <label>Mensaje</label>
        <textarea name="text" required
          placeholder="Escribe tu mensaje..."></textarea>

        <button class="enruta-primary" type="submit">
          GUARDAR MENSAJE
        </button>
      </form>

      <h2>Mis mensajes</h2>
      ${cards || emptyMessage("No tienes mensajes guardados.")}
      ${localOnlyNotice()}
    `);
  }

  // ================================================
  // MÓDULO: PERFIL DE EMERGENCIA
  // ================================================

  function renderProfile() {
    const profile = getLocal(STORAGE.profile, {});

    moduleShell("perfil", `
      <div class="enruta-card enruta-sos">
        <h3>EMERGENCIA</h3>
        <p>
          Si necesitas ayuda inmediata, contacta a los servicios
          de emergencia correspondientes.
        </p>
        <a href="tel:133">CARABINEROS 133</a>
        <a href="tel:131">AMBULANCIA 131</a>
        <a href="tel:132">BOMBEROS 132</a>
      </div>

      <form class="enruta-form" id="profileForm">
        <h2>Mi información de emergencia</h2>

        <label>Nombre completo</label>
        <input name="name" required
          value="${escapeHTML(profile.name || "")}">

        <label>Grupo sanguíneo</label>
        <select name="blood">
          <option value="">No informado</option>
          ${["O+","O-","A+","A-","B+","B-","AB+","AB-"]
            .map(value => `
              <option value="${value}"
                ${profile.blood === value ? "selected" : ""}>
                ${value}
              </option>
            `).join("")}
        </select>

        <label>Alergias</label>
        <textarea name="allergies"
          placeholder="Indica tus alergias">${escapeHTML(profile.allergies || "")}</textarea>

        <label>Enfermedades o condiciones importantes</label>
        <textarea name="conditions"
          placeholder="Información médica importante">${escapeHTML(profile.conditions || "")}</textarea>

        <label>Medicamentos importantes</label>
        <textarea name="medications"
          placeholder="Medicamentos">${escapeHTML(profile.medications || "")}</textarea>

        <label>Contacto de emergencia</label>
        <input name="contact"
          value="${escapeHTML(profile.contact || "")}"
          placeholder="Nombre del contacto">

        <label>Teléfono de emergencia</label>
        <input name="phone" type="tel"
          value="${escapeHTML(profile.phone || "")}"
          placeholder="+56 9...">

        <button class="enruta-primary" type="submit">
          GUARDAR MI PERFIL
        </button>
      </form>

      <div class="enruta-status">
        <strong>Privacidad:</strong>
        Tu información médica se guarda localmente en este dispositivo.
        Esta versión no la comparte automáticamente con otros conductores.
      </div>
    `);
  }

  // ================================================
  // GUARDADO DE FORMULARIOS
  // ================================================

  function formValues(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function handleFormSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    const handlers = {
      routeForm: () => {
        const data = formValues(form);
        const list = getLocal(STORAGE.routes, []);

        list.unshift({
          id: makeId(),
          ...data,
          date: data.date || new Date().toISOString(),
          createdAt: new Date().toISOString()
        });

        if (saveLocal(STORAGE.routes, list)) {
          notify("Ruta guardada correctamente.");
          renderRoutes();
        }
      },

      vehicleForm: () => {
        const data = formValues(form);
        const list = getLocal(STORAGE.vehicles, []);

        list.unshift({
          id: makeId(),
          ...data,
          createdAt: new Date().toISOString()
        });

        if (saveLocal(STORAGE.vehicles, list)) {
          notify("Vehículo guardado correctamente.");
          renderVehicles();
        }
      },

      placeForm: () => {
        const data = formValues(form);
        const list = getLocal(STORAGE.places, []);

        list.unshift({
          id: makeId(),
          ...data,
          createdAt: new Date().toISOString()
        });

        if (saveLocal(STORAGE.places, list)) {
          notify("Lugar guardado correctamente.");
          renderPlaces();
        }
      },

      groupForm: () => {
        const data = formValues(form);
        const list = getLocal(STORAGE.groups, []);

        const code = Math.random()
          .toString(36).substring(2, 8).toUpperCase();

        list.unshift({
          id: makeId(),
          ...data,
          code,
          owner: currentUser?.email || "Conductor",
          createdAt: new Date().toISOString()
        });

        if (saveLocal(STORAGE.groups, list)) {
          notify(
            "Grupo creado. Código de referencia: " + code +
            ". Recuerda que todavía no permite unirse a otros usuarios."
          );
          renderGroups();
        }
      },

      messageForm: () => {
        const data = formValues(form);
        const list = getLocal(STORAGE.messages, []);

        list.unshift({
          id: makeId(),
          ...data,
          author: currentUser?.email || "Conductor",
          date: new Date().toISOString()
        });

        if (saveLocal(STORAGE.messages, list)) {
          notify("Mensaje guardado.");
          renderCommunication();
        }
      },

      profileForm: () => {
        const data = formValues(form);

        if (saveLocal(STORAGE.profile, {
          ...data,
          updatedAt: new Date().toISOString()
        })) {
          notify("Perfil de emergencia guardado.");
          renderProfile();
        }
      }
    };

    if (handlers[form.id]) {
      event.preventDefault();

      if (!requireUser()) return;

      handlers[form.id]();
    }
  }

  // ================================================
  // ELIMINAR REGISTROS
  // ================================================

  function deleteRecord(type, id) {
    const settings = {
      route: [STORAGE.routes, renderRoutes],
      vehicle: [STORAGE.vehicles, renderVehicles],
      place: [STORAGE.places, renderPlaces],
      group: [STORAGE.groups, renderGroups],
      message: [STORAGE.messages, renderCommunication]
    };

    const setting = settings[type];
    if (!setting) return;

    if (!confirm("¿Seguro que deseas eliminar este registro?")) {
      return;
    }

    const [storageKey, renderer] = setting;
    const list = getLocal(storageKey, []);
    const updated = list.filter(item => item.id !== id);

    if (saveLocal(storageKey, updated)) {
      notify("Registro eliminado.");
      renderer();
    }
  }

  // ================================================
  // EVENTOS GENERALES
  // ================================================

  function initializeEvents() {
    document.addEventListener("click", async event => {
      const actionButton = event.target.closest("[data-action]");

      if (actionButton) {
        const action = actionButton.dataset.action;

        if (action === "home") {
          goHome();
          return;
        }

        if (action === "delete") {
          deleteRecord(
            actionButton.dataset.type,
            actionButton.dataset.id
          );
          return;
        }
      }

      const logout = event.target.closest("#logoutButton");

      if (logout) {
        if (!confirm("¿Deseas cerrar tu sesión?")) return;

        try {
          if (!checkDatabase()) return;

          const { error } = await db.auth.signOut();
          if (error) throw error;

          currentUser = null;
          removeUserBar();
          goHome();
          showAuth();
        } catch (error) {
          notify("No se pudo cerrar sesión: " + error.message);
        }

        return;
      }

      const nav = event.target.closest(".nav-item");

      if (nav) {
        const section = nav.dataset.section;

        if (section) {
          event.preventDefault();
          openSection(section);
        } else if (nav.getAttribute("href") === "#inicio") {
          event.preventDefault();
          goHome();
        }
      }
    });

    document.addEventListener("submit", handleFormSubmit);
  }

  // ================================================
  // INICIALIZACIÓN
  // ================================================

  async function initialize() {
    addStyles();
    initializeEvents();

    if (location.hash === "#inicio") {
      goHome();
    }

    await initializeAuth();

    console.info(
      "EN RUTA " + VERSION + " iniciado correctamente."
    );
  }

  // ================================================
  // ARRANQUE
  // ================================================

  initialize().catch(error => {
    console.error("EN RUTA: Error de inicialización", error);
    notify("EN RUTA tuvo un problema al iniciarse.");
  });

})();
          
