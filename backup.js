/** Identifier written into every backup file, checked again on import. */
const BACKUP_APP_ID = "MyHealthiPay";

/** Format version of the backup file. */
const BACKUP_VERSION = 1;

/** List properties a valid backup must contain (as arrays). */
const BACKUP_LIST_KEYS = ["clients", "notPayingClients", "paymentCompleteClients", "trashClients", "archivClients"];

/**
 * Collects the in-memory client lists.
 * @returns {object} Client data with the five lists.
 */
function collectClientData() {
  return { clients, notPayingClients, paymentCompleteClients, trashClients, archivClients };
}

/**
 * Loads all stored QR photos from Firebase.
 * @returns {Promise<{photos: object, complete: boolean}>} Photos (id → data URL) and whether loading worked.
 */
async function loadAllPhotos() {
  try {
    return { photos: (await loadData("qrPhotos")) || {}, complete: true };
  } catch (err) {
    console.error("QR-Fotos für Backup nicht ladbar:", err);
    return { photos: {}, complete: false };
  }
}

/**
 * Builds the complete backup object (client lists + QR photos).
 * @returns {Promise<{backup: object, complete: boolean}>} Backup and whether photos are included.
 */
async function buildBackup() {
  const { photos, complete } = await loadAllPhotos();
  const backup = {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    clientData: collectClientData(),
    qrPhotos: photos
  };
  return { backup, complete };
}

/**
 * Builds a file name like "myhealthipay-backup-2026-11-27-1435.json".
 * @returns {string} File name.
 */
function buildBackupFileName() {
  const time = new Date().toTimeString().slice(0, 5).replace(":", "");
  return `myhealthipay-backup-${getTodayIsoDate()}-${time}.json`;
}

/**
 * Downloads a complete backup as JSON file.
 * @returns {Promise<boolean>} True if the file was created.
 */
async function downloadBackup() {
  try {
    const { backup, complete } = await buildBackup();
    const json = JSON.stringify(backup, null, 2);
    downloadFile(new File([json], buildBackupFileName(), { type: "application/json" }));
    if (!complete) alert("Backup ohne QR-Fotos erstellt (Server nicht erreichbar).");
    return true;
  } catch (err) {
    console.error("Backup fehlgeschlagen:", err);
    alert("Backup konnte nicht erstellt werden.");
    return false;
  }
}

/**
 * Checks that a parsed file really is a usable MyHealthiPay backup.
 * @param {any} backup - Parsed JSON.
 * @returns {void}
 * @throws {Error} If the structure is not valid.
 */
function validateBackup(backup) {
  if (!backup || backup.app !== BACKUP_APP_ID) throw new Error("Keine MyHealthiPay-Backup-Datei.");
  if (backup.version !== BACKUP_VERSION) throw new Error(`Unbekannte Backup-Version: ${backup.version}`);
  const data = backup.clientData;
  if (!data || !BACKUP_LIST_KEYS.every((key) => Array.isArray(data[key]))) {
    throw new Error("Backup-Datei ist unvollständig.");
  }
  if (backup.qrPhotos !== null && typeof backup.qrPhotos !== "object") {
    throw new Error("QR-Fotos im Backup sind ungültig.");
  }
}

/**
 * Reads and validates a backup file.
 * @param {File} file - Selected JSON file.
 * @returns {Promise<object>} Valid backup.
 * @throws {Error} If the file cannot be read or is invalid.
 */
async function readBackupFile(file) {
  const backup = JSON.parse(await file.text());
  validateBackup(backup);
  return backup;
}

/**
 * Counts the invoices in a backup for the confirmation dialog.
 * @param {object} backup - Valid backup.
 * @returns {string} Summary like "12 Rechnungen, 5 Fotos, Stand 2026-11-27".
 */
function summarizeBackup(backup) {
  const lists = BACKUP_LIST_KEYS.filter((key) => key !== "clients");
  const invoices = lists.reduce((sum, key) => sum + backup.clientData[key].length, 0);
  const photos = Object.keys(backup.qrPhotos || {}).length;
  return `${invoices} Rechnungen, ${photos} Fotos, Stand ${String(backup.exportedAt).slice(0, 10)}`;
}

/**
 * Asks the user to confirm replacing all current data with the backup.
 * @param {object} backup - Valid backup.
 * @returns {boolean} True if confirmed.
 */
function confirmRestore(backup) {
  return confirm(
    `Backup einspielen? (${summarizeBackup(backup)})\n\n` +
    "ALLE aktuellen Daten werden ersetzt – auf allen Geräten.\n" +
    "Vorher wird automatisch ein Backup des aktuellen Stands heruntergeladen."
  );
}

/**
 * Writes the backup into memory, Firebase and the local backup, then re-renders.
 * @param {object} backup - Valid backup.
 * @returns {Promise<void>}
 * @throws {Error} If writing to Firebase fails.
 */
async function restoreBackup(backup) {
  await putData("qrPhotos", backup.qrPhotos || {});
  applyClientData(backup.clientData);
  ensureClientIds();
  editingKeys.clear();
  syncState.offlineData = false;
  syncState.offlineChanges = false;
  await saveNow();
  renderClient();
  renderAllLists();
}

/**
 * Handles a selected backup file: validate, confirm, safety backup, restore.
 * @param {Event} event - Change event of the file input.
 * @returns {Promise<void>}
 */
async function handleBackupFile(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (!navigator.onLine) return alert("Backup einspielen geht nur mit Internetverbindung.");
  try {
    const backup = await readBackupFile(file);
    if (!confirmRestore(backup)) return;
    if (!(await downloadBackup())) return;
    await restoreBackup(backup);
    alert("Backup wurde eingespielt.");
  } catch (err) {
    console.error("Backup einspielen fehlgeschlagen:", err);
    alert(`Backup konnte nicht eingespielt werden: ${err.message}`);
  }
}

/**
 * Wires the backup buttons and the hidden file input.
 * @returns {void}
 */
function initBackup() {
  const exportBtn = document.getElementById("backup_export_btn");
  const importBtn = document.getElementById("backup_import_btn");
  const input = document.getElementById("backup_file_input");
  if (!exportBtn || !importBtn || !input) return console.error("Backup-Elemente fehlen im DOM.");
  exportBtn.addEventListener("click", downloadBackup);
  importBtn.addEventListener("click", () => input.click());
  input.addEventListener("change", handleBackupFile);
}

document.addEventListener("DOMContentLoaded", initBackup);
