/** Registers the service worker so the app can run offline and be installed. */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register("./service-worker.js")
    .catch((err) => console.error("Service-Worker-Registrierung fehlgeschlagen:", err));
}

window.addEventListener("load", registerServiceWorker);
