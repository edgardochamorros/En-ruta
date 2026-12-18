
// =====================================================
// EN RUTA 3.0.1
// APLICACION PRINCIPAL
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
    window.__ENRUTA_APP_STARTED__ = false;
    return;
  }

  const state = {
    version: VERSION,
    user: null,
    profile: null,
    vehicle: null,
    currentSection: "inicio",
    loading: false,
    online: navigator.onLine
  };

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  const notify = (message, type = "info") => {
    let box = $("#enruta-notification");

    if (!box) {
      box = document.createElement("div");
      box.id = "enruta-notification";
      box.className = "enruta-notification";
      document.body.appendChild(box);
    }

    box.textContent = message;
    box.dataset.type = type;
    box.classList.add("visible");

    clearTimeout(box._timer);

    box._timer = setTimeout(() => {
      box.classList.remove("visible");
    }, 3500);
  };

  const setLoading = (value) => {
    state.loading = Boolean(value);
    document.body.classList.toggle(
      "enruta-loading",
      state.loading
    );
  };

  const navigate = (section) => {
    if (!section) return;

    state.currentSection = section;

    $$("[data-section]").forEach(element => {
      element.classList.toggle(
        "active",
        element.dataset.section === section
      );
    });

    $$("[data-page]").forEach(page => {
      page.hidden = page.dataset.page !== section;
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    window.dispatchEvent(
      new CustomEvent("enruta:navigate", {
        detail: { section }
      })
    );
  };

  document.addEventListener("click", event => {
    const button = event.target.closest(
      "[data-navigate], [data-section]"
    );

    if (!button) return;

    event.preventDefault();
    navigate(button.dataset.navigate || button.dataset.section);
  });

  window.addEventListener("online", () => {
    state.online = true;
    notify("Conexión a internet recuperada", "success");
  });

  window.addEventListener("offline", () => {
    state.online = false;
    notify("Sin conexión a internet", "warning");
  });

  window.ENRUTA = {
    VERSION,
    state,
    $,
    $$,
    escapeHTML,
    notify,
    setLoading,
    navigate
  };

  console.log(
    `EN RUTA ${VERSION}: aplicación inicializada`
  );
})();

(() => {
  "use strict";

  const app = window.ENRUTA;

  if (!app) {
    console.error("EN RUTA: Falta inicializar la parte 1");
    return;
  }

  const { $, $$, notify, escapeHTML, state } = app;
  const vehicleFields = {
    patente: "",
    marca: "",
    modelo: "",
    year: "",
    tipo: "",
    kilometraje: ""
  };
  const getVehicleForm = () => {
    const form = $("#vehicle-form");
    if (!form) return null;
    const data = new FormData(form);
    return {
      patente: String(data.get("patente") || "")
        .trim().toUpperCase(),
      marca: String(data.get("marca") || "").trim(),
      modelo: String(data.get("modelo") || "").trim(),
      year: String(data.get("year") || "").trim(),
      tipo: String(data.get("tipo") || "").trim(),
      kilometraje: Number(data.get("kilometraje") || 0)
    };
  };
  const validateVehicle = vehicle => {
    if (!vehicle.patente) {
      notify("Ingresa la patente del vehículo", "warning");
      return false;
    }
    if (!vehicle.tipo) {
      notify("Selecciona el tipo de vehículo", "warning");
      return false;
    }
    return true;
  };
  const saveVehicle = async vehicle => {
    if (!validateVehicle(vehicle)) return false;

    state.vehicle = vehicle;

    window.dispatchEvent(
      new CustomEvent("enruta:vehicle-updated", {
        detail: vehicle
      })
    );

    notify("Vehículo preparado correctamente", "success");

    return true;
  };

  document.addEventListener("submit", async event => {
    if (event.target.id !== "vehicle-form") return;

    event.preventDefault();

    const vehicle = getVehicleForm();

    if (vehicle) await saveVehicle(vehicle);
  });
  const maintenanceTypes = [
    "Cambio de aceite",
    "Filtro de aceite",
    "Filtro de aire",
    "Neumáticos",
    "Frenos",
    "Batería",
    "Revisión técnica",
    "Otro"
  ];

  const maintenanceRecords = [];

  const addMaintenance = record => {
    if (!record || !record.type) {
      notify("Selecciona un mantenimiento", "warning");
      return false;
    }

    const item = {
      id: crypto.randomUUID(),
      type: record.type,
      date: record.date || new Date().toISOString(),
      mileage: Number(record.mileage || 0),
      notes: String(record.notes || "").trim()
    };

    maintenanceRecords.unshift(item);

    window.dispatchEvent(
      new CustomEvent("enruta:maintenance-added", {
        detail: item
      })
    );

    notify("Mantenimiento agregado", "success");

    return item;
  };

  const routes = [
    {
      id: "iquique-santiago",
      name: "Iquique - Santiago",
      origin: "Iquique, Chile",
      destination: "Santiago, Chile"
    },
    {
      id: "iquique-arica",
      name: "Iquique - Arica",
      origin: "Iquique, Chile",
      destination: "Arica, Chile"
    },
    {
      id: "iquique-san-pedro",
      name: "Iquique - San Pedro de Atacama",
      origin: "Iquique, Chile",
      destination: "San Pedro de Atacama, Chile"
    }
  ];

  const openRoute = routeId => {
    const route = routes.find(item => item.id === routeId);

    if (!route) {
      notify("No se encontró la ruta", "warning");
      return;
    }

    const url =
      "https://www.google.com/maps/dir/" +
      encodeURIComponent(route.origin) +
      "/" +
      encodeURIComponent(route.destination);

    window.open(url, "_blank", "noopener");

    return route;
  };

  const openSafePlaces = () => {
    const url =
      "https://www.google.com/maps/search/" +
      encodeURIComponent("Carabineros hospitales servicentros Chile");

    window.open(url, "_blank", "noopener");
  };
  Object.assign(app, {
    vehicleFields,
    maintenanceTypes,
    maintenanceRecords,
    routes,
    getVehicleForm,
    validateVehicle,
    saveVehicle,
    addMaintenance,
    openRoute,
    openSafePlaces
  });

  console.log("EN RUTA: Parte 2 preparada");

})();

(() => {
  "use strict";

  const app = window.ENRUTA;

  if (!app) {
    console.error("EN RUTA: No se encontró la aplicación");
    return;
  }

  const { $, $$, notify, escapeHTML, state } = app;

  const emergencyProfile = {
    fullName: "",
    bloodType: "",
    allergies: "",
    diseases: "",
    medications: "",
    emergencyContact: "",
    emergencyPhone: "",
    additionalInfo: ""
  };

  const saveEmergencyProfile = data => {
    Object.keys(emergencyProfile).forEach(key => {
      if (data[key] !== undefined) {
        emergencyProfile[key] = String(data[key]).trim();
      }
    });

    window.dispatchEvent(
      new CustomEvent("enruta:emergency-profile-updated", {
        detail: { ...emergencyProfile }
      })
    );

    notify("Perfil de emergencia actualizado", "success");

    return { ...emergencyProfile };
  };

  const getEmergencyProfile = () => ({
    ...emergencyProfile
  });

  const emergencyContacts = [];

  const addEmergencyContact = contact => {
    if (!contact || !contact.name || !contact.phone) {
      notify("Completa nombre y teléfono", "warning");
      return false;
    }

    const item = {
      id: crypto.randomUUID(),
      name: String(contact.name).trim(),
      phone: String(contact.phone).trim(),
      relationship: String(contact.relationship || "").trim()
    };

    emergencyContacts.push(item);

    window.dispatchEvent(
      new CustomEvent("enruta:contact-added", {
        detail: item
      })
    );

    notify("Contacto agregado", "success");

    return item;
  };

  const callEmergencyContact = id => {
    const contact = emergencyContacts.find(item => item.id === id);

    if (!contact) return false;

    window.location.href =
      "tel:" + encodeURIComponent(contact.phone);

    return true;
  };

  const activateSOS = () => {
    if (!navigator.geolocation) {
      notify("Tu dispositivo no permite obtener ubicación", "warning");
      return false;
    }

    notify("Obteniendo ubicación para emergencia...", "info");

    navigator.geolocation.getCurrentPosition(
      position => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        const locationUrl =
          `https://www.google.com/maps?q=${latitude},${longitude}`;

        const sosData = {
          latitude,
          longitude,
          accuracy: position.coords.accuracy,
          locationUrl,
          timestamp: new Date().toISOString(),
          profile: getEmergencyProfile(),
          vehicle: state.vehicle
        };

        window.dispatchEvent(
          new CustomEvent("enruta:sos-activated", {
            detail: sosData
          })
        );

        notify("Ubicación obtenida correctamente", "success");

        app.lastSOS = sosData;
      },
      error => {
        console.error("Error de ubicación:", error);

        notify(
          "No fue posible obtener tu ubicación. Revisa los permisos GPS.",
          "warning"
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );

    return true;
  };

  const groups = [];

  const createGroup = data => {
    if (!data || !data.name) {
      notify("Ingresa un nombre para el grupo", "warning");
      return false;
    }

    const group = {
      id: crypto.randomUUID(),
      name: String(data.name).trim(),
      description: String(data.description || "").trim(),
      members: [],
      createdAt: new Date().toISOString()
    };

    groups.push(group);

    window.dispatchEvent(
      new CustomEvent("enruta:group-created", {
        detail: group
      })
    );

    notify("Grupo creado", "success");

    return group;
  };

  const joinGroup = (groupId, member) => {
    const group = groups.find(item => item.id === groupId);

    if (!group || !member) return false;

    group.members.push({
      id: crypto.randomUUID(),
      name: String(member.name || "Conductor"),
      joinedAt: new Date().toISOString()
    });

    window.dispatchEvent(
      new CustomEvent("enruta:group-updated", {
        detail: group
      })
    );

    return group;
  };


  const openGroupCommunication = () => {
    notify(
      "La comunicación por radio o llamada requiere integrar un servicio externo.",
      "info"
    );
  };

  const openWhatsApp = phone => {
    const number = String(phone || "").replace(/[^\d]/g, "");

    if (!number) {
      notify("Número de teléfono no válido", "warning");
      return false;
    }

    window.open(
      "https://wa.me/" + number,
      "_blank",
      "noopener"
    );

    return true;
  };

  document.addEventListener("click", event => {
    const emergencyHomeButton = event.target.closest("#emergencyButton");
    if (emergencyHomeButton) {
      event.preventDefault();
      if (confirm("¿Deseas activar el sistema SOS y obtener tu ubicación?")) activateSOS();
      return;
    }

    const profileHomeButton = event.target.closest("#profileButton");
    if (profileHomeButton) {
      event.preventDefault();
      app.navigate("perfil");
      return;
    }

    const sosButton = event.target.closest("[data-sos]");

    if (sosButton) {
      event.preventDefault();

      if (confirm("¿Deseas activar el sistema SOS y obtener tu ubicación?")) {
        activateSOS();
      }

      return;
    }

    const safeButton = event.target.closest("[data-safe-places]");

    if (safeButton) {
      event.preventDefault();
      app.openSafePlaces();
    }
  });

  Object.assign(app, {
    emergencyProfile,
    emergencyContacts,
    groups,
    saveEmergencyProfile,
    getEmergencyProfile,
    addEmergencyContact,
    callEmergencyContact,
    activateSOS,
    createGroup,
    joinGroup,
    openGroupCommunication,
    openWhatsApp
  });

  document.body.dataset.enrutaVersion = app.VERSION;

  window.dispatchEvent(
    new CustomEvent("enruta:ready", {
      detail: {
        version: app.VERSION,
        ready: true
      }
    })
  );

  console.log("EN RUTA 3.0.1: Inicialización finalizada");

})();

