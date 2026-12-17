
/* EN RUTA - APLICACIÓN PRINCIPAL */

(() => {
  "use strict";

  const sectionNames = {
    rutas: "Mis rutas",
    vehiculos: "Mis vehículos",
    lugares: "Lugares útiles",
    grupos: "Grupos de viaje",
    comunicacion: "Comunicación",
    perfil: "Perfil de emergencia"
  };

  const sectionDescriptions = {
    rutas: "Planifica recorridos, guarda destinos y organiza tus viajes por Chile.",
    vehiculos: "Registra tus vehículos, kilometraje, mantenciones, documentos y servicios.",
    lugares: "Encuentra combustible, talleres, descanso y puntos de asistencia.",
    grupos: "Crea grupos de viaje e invita a otros conductores.",
    comunicacion: "Espacio preparado para herramientas de comunicación grupal.",
    perfil: "Completa tus datos de emergencia para facilitar la asistencia."
  };

  const main = document.querySelector("main");
  const homeMarkup = main ? main.innerHTML : "";

  function showMessage(title, message) {
    let dialog = document.getElementById("enruta-dialog");

    if (!dialog) {
      dialog = document.createElement("div");
      dialog.id = "enruta-dialog";
      dialog.className = "r360-dialog";

      dialog.innerHTML = `
        <div class="r360-dialog-backdrop" data-close="true"></div>

        <section class="r360-dialog-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enruta-dialog-title">

          <button class="r360-dialog-close"
            type="button"
            aria-label="Cerrar">×</button>

          <p class="eyebrow">EN RUTA</p>

          <h2 id="enruta-dialog-title"></h2>

          <p class="r360-dialog-message"></p>

          <button class="r360-dialog-ok"
            type="button">Entendido</button>

        </section>
      `;

      document.body.appendChild(dialog);

      dialog.addEventListener("click", (event) => {
        if (event.target.matches(
          "[data-close], .r360-dialog-close, .r360-dialog-ok"
        )) {
          dialog.classList.remove("is-open");
        }
      });
    }

    dialog.querySelector("#enruta-dialog-title").textContent = title;

    dialog.querySelector(".r360-dialog-message").textContent = message;

    dialog.classList.add("is-open");
  }

  function updateNav(section) {
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle(
        "active",
        item.getAttribute("href") === "#inicio"
          ? section === "inicio"
          : item.dataset.section === section
      );
    });
  }

  function moduleIcon(section) {
    const icons = {
      rutas: "🧭",
      vehiculos: "🏍️",
      lugares: "📍",
      grupos: "👥",
      comunicacion: "📡",
      perfil: "🛡️"
    };

    return icons[section] || "✨";
  }

  function openSection(section) {
    if (!sectionNames[section]) return;

    updateNav(section);

    if (!main) {
      showMessage(
        sectionNames[section],
        sectionDescriptions[section]
      );
      return;
    }

    main.innerHTML = `
      <div class="container">

        <section class="module-view">

          <button class="back-button"
            type="button"
            id="backHome">
            ← Volver al inicio
          </button>

          <p class="eyebrow">
            CENTRO DE CONTROL · EN RUTA
          </p>

          <h1 class="module-title">
            ${sectionNames[section]}
          </h1>

          <p class="module-description">
            ${sectionDescriptions[section]}
          </p>

          <div class="module-placeholder">

            <div class="module-placeholder-icon">
              ${moduleIcon(section)}
            </div>

            <h2>Estamos preparando este módulo</h2>

            <p>
              Esta sección se desarrollará por etapas.
              Las funciones se conectarán progresivamente
              a los servicios de EN RUTA.
            </p>

          </div>

        </section>

      </div>
    `;

    document.getElementById("backHome")
      .addEventListener("click", goHome);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function goHome() {
    if (!main) return;

    main.innerHTML = homeMarkup;

    updateNav("inicio");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  document.addEventListener("click", (event) => {

    const sectionButton = event.target.closest("[data-section]");

    if (sectionButton) {
      event.preventDefault();

      openSection(sectionButton.dataset.section);

      return;
    }

    if (event.target.closest("#emergencyButton")) {

      showMessage(
        "Centro de emergencias",
        "Tu función SOS todavía requiere configurar el perfil de emergencia y los contactos. Si existe una emergencia real, llama a los servicios oficiales correspondientes. No dependas de esta aplicación para solicitar ayuda."
      );

      return;
    }

    if (event.target.closest("#profileButton")) {
      openSection("perfil");
    }

  });

  document.addEventListener("click", (event) => {

    const homeLink = event.target.closest('a[href="#inicio"]');

    if (homeLink) {
      event.preventDefault();
      goHome();
    }

  });

  const extraStyles = document.createElement("style");

  extraStyles.textContent = `
    .r360-dialog {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 50;
      align-items: center;
      justify-content: center;
      padding: 22px;
    }

    .r360-dialog.is-open {
      display: flex;
    }

    .r360-dialog-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(0,0,0,.72);
      backdrop-filter: blur(5px);
    }

    .r360-dialog-card {
      position: relative;
      width: min(100%,420px);
      padding: 24px;
      border: 1px solid rgba(0,217,255,.35);
      border-radius: 20px;
      background: #101e30;
      box-shadow: 0 20px 70px rgba(0,0,0,.45);
    }

    .r360-dialog-card h2 {
      margin: 0 28px 10px 0;
    }

    .r360-dialog-message {
      color: #9aadc1;
      font-size: 13px;
      line-height: 1.65;
    }

    .r360-dialog-close {
      position: absolute;
      top: 12px;
      right: 14px;
      border: 0;
      background: none;
      color: #dce8f2;
      font-size: 27px;
      cursor: pointer;
    }

    .r360-dialog-ok {
      width: 100%;
      margin-top: 12px;
      padding: 12px;
      border: 0;
      border-radius: 12px;
      background: linear-gradient(100deg,#00D9FF,#398cff);
      color: #06111d;
      font-weight: 800;
      cursor: pointer;
    }

    .module-view {
      padding: 28px 2px;
    }

    .back-button {
      margin-bottom: 28px;
      padding: 9px 12px;
      border: 1px solid rgba(157,190,220,.18);
      border-radius: 10px;
      background: #101e30;
      color: #c6d6e5;
      cursor: pointer;
    }

    .module-title {
      margin: 0;
      font-size: clamp(32px,8vw,48px);
      letter-spacing: -1.8px;
    }

    .module-description {
      max-width: 520px;
      color: #9aadc1;
      font-size: 14px;
      line-height: 1.7;
    }

    .module-placeholder {
      margin-top: 28px;
      padding: 28px 20px;
      border: 1px solid rgba(0,217,255,.2);
      border-radius: 18px;
      background: #101e30;
      text-align: center;
    }

    .module-placeholder-icon {
      font-size: 42px;
    }

    .module-placeholder h2 {
      margin-top: 14px;
      font-size: 18px;
    }

    .module-placeholder p {
      color: #9aadc1;
      font-size: 12px;
      line-height: 1.65;
    }
  `;

  document.head.appendChild(extraStyles);

  const appAPI = Object.freeze({
    openSection,
    goHome,
    version: "1.0.0"
  });

  window.ENRUTA = appAPI;

  // Compatibilidad con integraciones anteriores.
  window.RUTA360 = appAPI;

  console.info("EN RUTA inicializada · versión 1.0.0");

})();
