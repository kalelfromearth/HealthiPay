/**
 * Sync state between memory, Firebase and the local storage backup.
 * offlineData: current data came from the local backup (may be outdated).
 * offlineChanges: changes were made that are not yet in Firebase.
 */
const syncState = {
  saveTimer: null,
  debounceMs: 500,
  offlineData: false,
  offlineChanges: false
};

/**
 * Loads client data from Firebase; falls back to the local backup on error.
 * @returns {Promise<void>}
 */
async function initClientsData() {
  try {
    const data = await loadData("clientData");
    if (data) applyServerData(data);
    else await saveAllToFirebase();
  } catch (err) {
    console.error("initClientsData error:", err);
    loadOfflineBackup();
  }
}

/**
 * Applies fresh Firebase data, marks it as up to date and mirrors it locally.
 * @param {object} data - Data loaded from Firebase.
 * @returns {void}
 */
function applyServerData(data) {
  applyClientData(data);
  syncState.offlineData = false;
  syncState.offlineChanges = false;
  backupLocally();
  if (ensureClientIds()) scheduleSave();
}

/**
 * Loads the local backup and marks the data as possibly outdated.
 * @returns {void}
 */
function loadOfflineBackup() {
  try {
    loadAllFromLocalStorage();
    console.warn("Fallback: Daten aus LocalStorage geladen.");
  } catch (err) {
    console.error("Lokales Backup unlesbar:", err);
  }
  syncState.offlineData = true;
}

/**
 * Mirrors the current in-memory data into local storage.
 * @returns {void}
 */
function backupLocally() {
  try {
    saveAllToLocalStorage();
  } catch (err) {
    console.error("Lokales Backup fehlgeschlagen:", err);
  }
}

/**
 * Cancels a pending debounced save.
 * @returns {void}
 */
function clearPendingSave() {
  if (syncState.saveTimer) clearTimeout(syncState.saveTimer);
  syncState.saveTimer = null;
}

/**
 * Saves immediately. Data loaded from the offline backup is never pushed to
 * Firebase automatically – it is only kept locally until the user decides.
 * @returns {Promise<void>}
 */
async function saveNow() {
  clearPendingSave();
  backupLocally();
  if (syncState.offlineData) {
    syncState.offlineChanges = true;
    return;
  }
  try {
    await saveAllToFirebase();
  } catch (err) {
    console.error("Fehler beim Speichern, nur lokal gesichert:", err);
    syncState.offlineChanges = true;
  }
}

/**
 * Debounces saves so quick consecutive changes cause only one write.
 * @returns {void}
 */
function scheduleSave() {
  clearPendingSave();
  syncState.saveTimer = setTimeout(saveNow, syncState.debounceMs);
}

/**
 * Cancels any pending debounced save and saves immediately.
 * @returns {Promise<void>}
 */
async function forceSaveNow() {
  await saveNow();
}

/**
 * Asks the user what to do with changes that never reached Firebase.
 * @returns {Promise<void>}
 */
async function resolveOfflineChanges() {
  const upload = confirm(
    "Es gibt Änderungen, die noch nicht auf dem Server sind.\n\n" +
    "OK = diese Änderungen hochladen\nAbbrechen = verwerfen und Stand vom Server laden"
  );
  syncState.offlineChanges = false;
  syncState.offlineData = false;
  if (upload) return saveNow();
  return reloadFromServer();
}

/**
 * Loads fresh data from Firebase and re-renders the lists.
 * @returns {Promise<void>}
 */
async function reloadFromServer() {
  try {
    const data = await loadData("clientData");
    if (!data) return;
    applyServerData(data);
    renderAllLists();
  } catch (err) {
    syncState.offlineData = true;
    console.warn("Neu laden fehlgeschlagen (offline?):", err);
  }
}

/**
 * Brings this device up to date when the app becomes active or online again.
 * Skips the reload while a card is being edited, so no input gets lost.
 * @returns {Promise<void>}
 */
async function refreshFromServer() {
  if (!navigator.onLine) return;
  if (syncState.saveTimer) return saveNow();
  if (syncState.offlineChanges) return resolveOfflineChanges();
  if (editingKeys.size > 0) return;
  return reloadFromServer();
}

/**
 * Saves a pending change right away (e.g. when the app is hidden or closed).
 * @returns {void}
 */
function flushPendingSave() {
  if (syncState.saveTimer) saveNow();
}

/**
 * Handles the app becoming visible (refresh) or hidden (flush pending save).
 * @returns {void}
 */
function handleVisibilityChange() {
  if (document.visibilityState === "visible") refreshFromServer();
  else flushPendingSave();
}

/**
 * Registers the listeners that keep devices in sync.
 * @returns {void}
 */
function initSync() {
  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("online", refreshFromServer);
  window.addEventListener("pagehide", flushPendingSave);
}

document.addEventListener("DOMContentLoaded", initSync);
