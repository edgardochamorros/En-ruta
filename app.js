
/* ==========================================
   EN RUTA - APLICACIÓN PRINCIPAL
   VERSION 2.0
   AUTENTICACION + MIS RUTAS
========================================== */

(() => {
  "use strict";

  const main = document.querySelector("#inicio");
  if (!main) return;

  const homeMarkup = main.innerHTML;

  const sectionNames = {
    rutas: "Mis rutas",
    vehiculos: "Mis vehículos",
    lugares: "Lugares útiles",
    grupos: "Grupos de viaje",
    comunicacion: "Comunicación",
    perfil: "Perfil de emergencia"
  };

  const sectionDescriptions = {
    rutas: "Planifica recorridos y organiza tus viajes por Chile.",
    vehiculos: "Registra tus vehículos y mantenimientos.",
    lugares: "Encuentra servicios y puntos de apoyo.",
    grupos: "Conecta con otros conductores.",
    comunicacion: "Comunicación grupal.",
    perfil: "Tus datos de emergencia."
  };

  let db = null;
  let currentUser = null;
  let currentSection = "inicio";

  function message(text) {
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
    const style = document.createElement("style");

    style.textContent = `
      .auth-overlay {
        position:fixed;
        inset:0;
        z-index:100;
        background:rgba(3,9,20,.97);
        display:flex;
        align-items:center;
        justify-content:center;
        padding:20px;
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

      .auth-card label {
        display:block;
        color:#b9cee4;
        font-size:12px;
        margin:16px 0 7px;
      }

      .auth-card input {
        width:100%;
        padding:14px;
        color:white;
        background:#071322;
        border:1px solid rgba(0,217,255,.24);
        border-radius:11px;
        outline:none;
      }

      .auth-card input:focus {
        border-color:#00d9ff;
      }

      .auth-primary {
        width:100%;
        padding:14px;
        margin-top:20px;
        border:0;
        border-radius:11px;
        background:linear-gradient(100deg,#00d9ff,#087bff);
        color:#06111d;
        font-weight:900;
      }

      .auth-secondary {
        width:100%;
        margin-top:12px;
        padding:11px;
        background:transparent;
        color:#00d9ff;
        border:1px solid rgba(0,217,255,.25);
        border-radius:10px;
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
      }

      .route-form {
        margin-top:20px;
        padding:18px;
        background:#0c1729;
        border:1px solid rgba(0,217,255,.25);
        border-radius:16px;
      }

      .route-form label {
        display:block;
        margin:13px 0 6px;
        color:#a9bfd6;
        font-size:12px;
      }

      .route-form input,
      .route-form textarea {
        width:100%;
        padding:12px;
        border:1px solid rgba(0,217,255,.2);
        border-radius:9px;
        background:#071322;
        color:white;
      }

      .route-save {
        width:100%;
        margin-top:16px;
        padding:13px;
        border:0;
        border-radius:10px;
        background:linear-gradient(100deg,#00d9ff,#087bff);
        color:#06111d;
        font-weight:900;
      }

      .route-card {
        margin-top:12px;
        padding:16px;
        background:#10243b;
        border:1px solid rgba(0,217,255,.2);
        border-radius:14px;
      }

      .route-card h3 {
        margin:0 0 10px;
        color:#00d9ff;
      }

      .route-card p {
        color:#b7c9dc;
        font-size:12px;
        line-height:1.6;
        overflow-wrap:anywhere;
      }

      .route-delete {
        padding:9px 12px;
        color:white;
        background:#761c30;
        border:1px solid #ff536a;
        border-radius:8px;
      }

      .route-empty {
        padding:20px;
        text-align:center;
        color:#91a7c2;
        background:#0c1729;
        border-radius:14px;
        margin-top:18px;
      }

      .module-view {
        padding:25px 2px;
      }

      .module-title {
        font-size:clamp(30px,8vw,44px);
        margin:10px 0;
      }

      .module-description {
        color:#91a7c2;
        font-size:13px;
        line-height:1.7;
      }

      .back-button {
        padding:10px 14px;
        background:#10243b;
        color:#00d9ff;
        border:1px solid rgba(0,217,255,.25);
        border-radius:10px;
      }
    `;

    document.head.appendChild(style);
  }

  function createAuth() {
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
            <input id="loginEmail"
              type="email"
              autocomplete="email"
              required
              placeholder="correo@ejemplo.com">

            <label>Contraseña</label>
            <input id="loginPassword"
              type="password"
              autocomplete="current-password"
              required
              placeholder="Tu contraseña">

            <button class="auth-primary" type="submit">
              INICIAR SESIÓN
            </button>

          </form>

          <div class="auth-links">
            <button id="showRegister">Crear cuenta</button>
            <button id="showRecovery">Olvidé mi contraseña</button>
          </div>

        </div>

        <div id="authRegister" hidden>

          <h2>Crear cuenta</h2>
          <p>Regístrate para comenzar tu viaje.</p>

          <form id="registerForm">

            <label>Correo electrónico</label>
            <input id="registerEmail"
              type="email"
              autocomplete="email"
              required>

            <label>Contraseña</label>
            <input id="registerPassword"
              type="password"
              minlength="8"
              autocomplete="new-password"
              required
              placeholder="Mínimo 8 caracteres">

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
          <p>Te enviaremos un enlace de recuperación.</p>

          <form id="recoveryForm">

            <label>Correo electrónico</label>
            <input id="recoveryEmail"
              type="email"
              required
              placeholder="correo@ejemplo.com">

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
        document.getElementById("auth" + name).hidden =
          name.toLowerCase() !== view;
      });

      document.getElementById("authError").textContent = "";
    }

    overlay.querySelector("#showRegister").onclick =
      () => authView("register");

    overlay.querySelector("#showRecovery").onclick =
      () => authView("recovery");

    overlay.querySelectorAll("[data-auth-back]").forEach(button => {
      button.onclick = () => authView("login");
    });

    overlay.querySelector("#loginForm").onsubmit =
      async event => {
        event.preventDefault();

        const email =
          document.getElementById("loginEmail").value.trim();

        const password =
          document.getElementById("loginPassword").value;

        await authAction(async () => {
          const { error } = await db.auth.signInWithPassword({
            email,
            password
          });

          if (error) throw error;
        });
      };

    overlay.querySelector("#registerForm").onsubmit =
      async event => {
        event.preventDefault();

        const email =
          document.getElementById("registerEmail").value.trim();

        const password =
          document.getElementById("registerPassword").value;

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
            message(
              "Cuenta creada. Revisa tu correo y confirma tu dirección antes de iniciar sesión."
            );
          }
        });
      };

    overlay.querySelector("#recoveryForm").onsubmit =
      async event => {
        event.preventDefault();

        const email =
          document.getElementById("recoveryEmail").value.trim();

        await authAction(async () => {
          const { error } =
            await db.auth.resetPasswordForEmail(email, {
              redirectTo: location.origin
            });

          if (error) throw error;

          message("Si el correo está registrado, recibirás un enlace de recuperación.");
          authView("login");
        });
      };
  }

  async function authAction(action) {
    const errorBox = document.getElementById("authError");

    errorBox.textContent = "";

    try {
      await action();
    } catch (error) {
      console.error(error);
      errorBox.textContent = error.message || "No se pudo completar la operación.";
    }
  }

  function showAuth() {
    document.getElementById("enrutaAuth").style.display = "flex";
  }

  function hideAuth() {
    document.getElementById("enrutaAuth").style.display = "none";
  }

  function updateNav(section) {
    document.querySelectorAll(".nav-item").forEach(item => {
      const active =
        item.getAttribute("href") === "#inicio"
          ? section === "inicio"
          : item.dataset.section === section;

      item.classList.toggle("active", active);
    });
  }

  function addUserBar() {
    const container = main.querySelector(".container");
    if (!container) return;

    const bar = document.createElement("div");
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

  async function loadRoutes() {
    const list = document.getElementById("routeList");
    if (!list) return;

    list.innerHTML = '<p class="route-empty">Cargando recorridos...</p>';

    const { data, error } = await db
      .from("route_plans")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      list.innerHTML =
        '<p class="route-empty">No fue posible cargar los recorridos. Revisa la conexión y los permisos.</p>';
      return;
    }

    if (!data || data.length === 0) {
      list.innerHTML =
        '<div class="route-empty">Todavía no tienes recorridos guardados.<br>¡Crea tu primera ruta!</div>';
      return;
    }

    list.innerHTML = data.map(route => `
      <article class="route-card">
        <h3>${escapeHTML(route.title)}</h3>

        <p>
          <strong>Origen:</strong> ${escapeHTML(route.origin)}<br>
          <strong>Destino:</strong> ${escapeHTML(route.destination)}<br>
          <strong>Distancia:</strong>
          ${route.distance_km ?? "No indicada"} km<br>
          <strong>Tiempo:</strong>
          ${route.estimated_minutes ?? "No indicado"} minutos
        </p>

        ${route.notes ? `<p>${escapeHTML(route.notes)}</p>` : ""}

        <button class="route-delete"
          data-delete-route="${escapeHTML(route.id)}">
          Eliminar recorrido
        </button>
      </article>
    `).join("");
  }

  function openRoutes() {
    main.innerHTML = `
      <div class="container">
        <section class="module-view">

          <button class="back-button" id="backHome">
            ← Volver al inicio
          </button>

          <p class="eyebrow">CENTRO DE CONTROL · EN RUTA</p>

          <h1 class="module-title">Mis rutas</h1>

          <p class="module-description">
            Organiza tus recorridos y conserva tu historial de viajes.
          </p>

          <form class="route-form" id="routeForm">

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
              placeholder="Paradas, observaciones..."></textarea>

            <button class="route-save" type="submit">
              GUARDAR RECORRIDO
            </button>

          </form>

          <h2 class="section-title">
            MIS <span>RECORRIDOS GUARDADOS</span>
          </h2>

          <div id="routeList"></div>

        </section>
      </div>
    `;

    document.getElementById("backHome").onclick = goHome;

    document.getElementById("routeForm").onsubmit =
      async event => {
        event.preventDefault();

        const title = document.getElementById("routeTitle").value.trim();
        const origin = document.getElementById("routeOrigin").value.trim();
        const destination = document.getElementById("routeDestination").value.trim();

        const distance = document.getElementById("routeDistance").value;
        const minutes = document.getElementById("routeMinutes").value;

        const payload = {
          user_id: currentUser.id,
          title,
          origin,
          destination,
          distance_km: distance === "" ? null : Number(distance),
          estimated_minutes: minutes === "" ? null : Number(minutes),
          notes: document.getElementById("routeNotes").value.trim()
        };

        const button = event.submitter;
        button.disabled = true;
        button.textContent = "GUARDANDO...";

        try {
          const { error } = await db
            .from("route_plans")
            .insert(payload);

          if (error) throw error;

          message("¡Recorrido guardado correctamente!");
          event.target.reset();
          await loadRoutes();

        } catch (error) {
          console.error(error);
          message("No se pudo guardar el recorrido: " + error.message);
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
      message("No se pudo eliminar: " + error.message);
      return;
    }

    await loadRoutes();
  }

  function modulePlaceholder(section) {
    main.innerHTML = `
      <div class="container">
        <section class="module-view">

          <button class="back-button" id="backHome">
            ← Volver al inicio
          </button>

          <p class="eyebrow">CENTRO DE CONTROL · EN RUTA</p>

          <h1 class="module-title">
            ${sectionNames[section]}
          </h1>

          <p class="module-description">
            ${sectionDescriptions[section]}
          </p>

          <div class="route-empty">
            <div style="font-size:42px">🚧</div>
            <h2>Módulo en desarrollo</h2>
            <p>Esta función se habilitará en próximas actualizaciones.</p>
          </div>

        </section>
      </div>
    `;

    document.getElementById("backHome").onclick = goHome;
  }

  function openSection(section) {
    if (!currentUser) {
      showAuth();
      return;
    }

    if (!sectionNames[section]) return;

    currentSection = section;
    updateNav(section);

    if (section === "rutas") {
      openRoutes();
    } else {
      modulePlaceholder(section);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goHome() {
    main.innerHTML = homeMarkup;
    currentSection = "inicio";
    updateNav("inicio");

    if (currentUser) addUserBar();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderAuthenticated() {
    hideAuth();
    goHome();
  }

  document.addEventListener("click", async event => {
    const sectionButton = event.target.closest("[data-section]");

    if (sectionButton) {
      event.preventDefault();
      openSection(sectionButton.dataset.section);
      return;
    }

    if (event.target.closest('a[href="#inicio"]')) {
      event.preventDefault();
      goHome();
      return;
    }

    if (event.target.closest("#profileButton")) {
      if (!currentUser) {
        showAuth();
      } else {
        openSection("perfil");
      }
      return;
    }

    if (event.target.closest("#emergencyButton")) {
      message(
        "Centro de emergencias: esta función todavía no está habilitada. En una 
