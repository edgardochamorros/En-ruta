
/* ==========================================
   EN RUTA - CONEXIÓN SUPABASE
   Versión 1.0
   Proyecto y credenciales conservados
========================================== */

(() => {
  "use strict";

  const SUPABASE_URL =
    "https://pmhrctvhglccrveascde.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_1W2q6dMTHd77Ux2xUU1c-Q_MVLXQav6";

  const CDN =
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

  const conexion = (async () => {
    try {
      if (!window.supabase) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = CDN;
          script.onload = resolve;
          script.onerror = () =>
            reject(new Error("No se pudo cargar Supabase JS"));

          document.head.appendChild(script);
        });
      }

      const client = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
      );

      // Nombre nuevo
      window.ENRUTA_DB = client;

      // Compatibilidad con archivos anteriores
      window.RUTA360_DB = client;

      const { error } = await client.auth.getSession();

      if (error) throw error;

      console.log("EN RUTA: Supabase conectado.");

      return client;

    } catch (error) {
      console.error("EN RUTA: Error Supabase:", error);
      throw error;
    }
  })();

  // Nombre nuevo
  window.ENRUTA_SUPABASE_READY = conexion;

  // Compatibilidad anterior
  window.RUTA360_SUPABASE_READY = conexion;

})();
