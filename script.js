
const clients = [];
const notPayingClients = [];
const paymentCompleteClients = [];
const trashClients = [];
const archivClients = [];

/** Removes the first occurrence of an item from an array, if present. */
function removeFromArray(arr, item) {
    const i = arr.indexOf(item);
    if (i > -1) arr.splice(i, 1);
}

/** Removes a client from every list it might currently belong to. */
function removeFromAll(item) {
    removeFromArray(clients, item);
    removeFromArray(notPayingClients, item);
    removeFromArray(paymentCompleteClients, item);
    removeFromArray(trashClients, item);
    removeFromArray(archivClients, item);
}

/** Persists all client lists to Firebase under the "clientData" path. */
async function saveAllToFirebase() {
    const data = {
        clients,
        notPayingClients,
        paymentCompleteClients,
        trashClients,
        archivClients
    };
    await putData("clientData", data); // kommt aus firebase.js
}

/**
 * Replaces the content of one in-memory list with the given entries.
 * @param {object[]} list - Target list (mutated in place).
 * @param {any} entries - Entries from storage; ignored unless an array.
 * @returns {void}
 */
function replaceList(list, entries) {
    list.length = 0;
    if (Array.isArray(entries)) list.push(...entries.filter(Boolean));
}

/**
 * Replaces all in-memory client lists with the given stored data.
 * @param {object} data - Stored data with the five list properties.
 * @returns {void}
 */
function applyClientData(data) {
    replaceList(clients, data.clients);
    replaceList(notPayingClients, data.notPayingClients);
    replaceList(paymentCompleteClients, data.paymentCompleteClients);
    replaceList(trashClients, data.trashClients);
    replaceList(archivClients, data.archivClients);
}

/**
 * Loads all client lists from Firebase and replaces the in-memory arrays.
 * @returns {Promise<void>}
 */
async function loadAllFromFirebase() {
    const data = await loadData("clientData");
    if (data) applyClientData(data);
}


/**
 * Bootstraps the app: loads data and renders every list.
 * @returns {Promise<void>}
 */
async function init() {
    await initClientsData(); // zieht Firebase oder lädt das lokale Backup
    updateDateTime();
    renderClient();
    renderAllLists();
}

/**
 * Re-renders the four client list sections (not the new-client form).
 * @returns {void}
 */
function renderAllLists() {
    renderClientNotPaying();
    renderCompletedPayment();
    renderTrashClient();
    renderArchivClient();
}


/**
 * Schedules a save and re-renders the form and all client lists.
 * @returns {void}
 */
function updateAllViewsAndSave() {
    scheduleSave();
    renderClient();
    renderAllLists();
}


/** Reads the current value of an input element by id, or "" if missing. */
function getInputValue(id) {
    const input = document.getElementById(id);
    return input ? input.value : "";
}

/**
 * Creates a unique, stable id for a client.
 * @returns {string} Unique id.
 */
function createClientId() {
    if (window.crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Gives every client in every list an id if it has none yet (migration of old data).
 * @returns {boolean} True if at least one id was added.
 */
function ensureClientIds() {
    const lists = [clients, notPayingClients, paymentCompleteClients, trashClients, archivClients];
    let changed = false;
    lists.flat().forEach((client) => {
        if (client && !client.id) {
            client.id = createClientId();
            changed = true;
        }
    });
    return changed;
}

/**
 * Reads the new-client form fields.
 * Includes the extra QR data (IBAN, reference, currency) of the last scan, if any.
 * @returns {object} New client.
 */
function readNewClientForm() {
    const scan = pendingScanData || {};
    return {
        id: createClientId(),
        clientName: getInputValue("name_of_client"),
        amountDue: getInputValue("received_facture"),
        amountReceived: getInputValue("due_facture"),
        dueDate: getInputValue("date_for_paying"),
        creditorName: getInputValue("creditor_name").trim(),
        iban: scan.iban || "",
        reference: scan.reference || "",
        currency: scan.currency || ""
    };
}

/**
 * Reads the new-client form and adds the client to the "not paying" list.
 * Warns before creating an invoice that already exists.
 * @returns {void}
 */
function moveClientInClient() {
    const newClient = readNewClientForm();
    const { clientName, amountDue, amountReceived, dueDate } = newClient;
    if (!contollInputFields(clientName, amountDue, amountReceived, dueDate)) return;
    if (!confirmIfDuplicate(newClient)) return;
    pendingScanData = null;
    clients.push(newClient);
    notPayingClients.push(newClient);
    updateAllViewsAndSave();
    attachPendingPhoto(newClient);
}

/** Marks a "not paying" client as paid and moves it to the paid list. */
function moveToPaying(notPayingIndex) {
  const isPayingInputRef = document.getElementById(`is_paying_${notPayingIndex}`);
  const isPaying = isPayingInputRef.value;
  if (isPaying.trim() === "") {
    alert("Bitte das Datumsfeld ausfüllen!");
    return;
  }

  const client = notPayingClients[notPayingIndex];
  client.isPaying = isPaying;

  removeFromAll(client);
  paymentCompleteClients.push(client);

  updateAllViewsAndSave();
}


/** Moves a paid client to the trash list. */
function moveToTrash(paymentCompleteIndex) {
  const client = paymentCompleteClients[paymentCompleteIndex];
  removeFromAll(client);
  trashClients.push(client);

  updateAllViewsAndSave();
}


/** Moves a paid client to the archiv list. */
function moveToArchiv(paymentCompleteIndex) {
  const client = paymentCompleteClients[paymentCompleteIndex];
  removeFromAll(client);
  archivClients.push(client);

  updateAllViewsAndSave();
}


/** Moves a trashed client back to the paid list. */
function moveFromTrashtoPaid(trashIndex) {
  const client = trashClients[trashIndex];
  removeFromAll(client);
  paymentCompleteClients.push(client);

  updateAllViewsAndSave();
}


/** Moves a trashed client to the archiv list. */
function moveFromTrashToArchiv(trashIndex) {
  const client = trashClients[trashIndex];
  removeFromAll(client);
  archivClients.push(client);

  updateAllViewsAndSave();
}


/** Moves an archived client back to the trash list. */
function moveFromArchivToTrash(archivIndex) {
  const client = archivClients[archivIndex];
  removeFromAll(client);
  trashClients.push(client);

  updateAllViewsAndSave();
}


/** Moves an archived client back to the paid list. */
function moveFromArchivToPayed(archivIndex) {
  const client = archivClients[archivIndex];
  removeFromAll(client);
  paymentCompleteClients.push(client);

  updateAllViewsAndSave();
}

/** Permanently deletes a trashed client after user confirmation. */
function deleteFromTrash(trashIndex) {
    deletePermanently(trashClients[trashIndex]);
}

/**
 * Permanently deletes an archived client after user confirmation.
 * @param {number} archivIndex - Index in the archiv list.
 * @returns {void}
 */
function deleteFromArchiv(archivIndex) {
    deletePermanently(archivClients[archivIndex]);
}

/**
 * Checks whether an entry of the hidden "clients" log describes the given client.
 * Old log copies got their own ids on reload, so they are also matched by content.
 * @param {object} entry - Entry of the clients log.
 * @param {object} client - Client to delete.
 * @returns {boolean} True if the entry belongs to the client.
 */
function isLogCopyOf(entry, client) {
    if (entry === client || (client.id && entry.id === client.id)) return true;
    const keys = ["clientName", "amountDue", "amountReceived", "dueDate"];
    return keys.every((key) => entry[key] === client[key]);
}

/**
 * Removes the entries of a list for which the predicate returns true.
 * @param {object[]} list - List (mutated in place).
 * @param {(entry: object) => boolean} predicate - Removal condition.
 * @returns {void}
 */
function removeWhere(list, predicate) {
    for (let i = list.length - 1; i >= 0; i--) {
        if (list[i] && predicate(list[i])) list.splice(i, 1);
    }
}

/**
 * Removes a client from all visible lists (by identity/id only, so other invoices
 * with the same data stay untouched) and its copies from the hidden clients log.
 * @param {object} client - Client to remove.
 * @returns {void}
 */
function purgeFromAllLists(client) {
    const sameEntry = (entry) => entry === client || (Boolean(client.id) && entry.id === client.id);
    [notPayingClients, paymentCompleteClients, trashClients, archivClients]
        .forEach((list) => removeWhere(list, sameEntry));
    removeWhere(clients, (entry) => isLogCopyOf(entry, client));
}

/**
 * Deletes a client for good: all lists, QR photo in Firebase and local backup.
 * @param {object} client - Client to delete.
 * @returns {void}
 */
function deletePermanently(client) {
    if (!client) return console.error("Eintrag zum Löschen nicht gefunden.");
    if (!confirm(`„${client.clientName}“ endgültig aus allen Systemen löschen?`)) return;
    purgeFromAllLists(client);
    if (client.hasQrPhoto && client.id) deleteQrPhoto(client.id);
    editingKeys.clear();
    renderClient();
    renderAllLists();
    forceSaveNow(); // sofort speichern (Firebase + lokales Backup), nicht erst nach 500 ms
}


/** Validates that all required client fields are filled and numeric where needed. */
function contollInputFields(clientName, amountDue, amountReceived, dueDate,) {
    if (
        clientName.trim() === "" ||
        amountDue.trim() === "" ||
        amountReceived.trim() === "" ||
        dueDate.trim() === ""
    ) {
        alert("Bitte alle Felder ausfüllen!");
        return false;
    }
    if (isNaN(amountReceived)) {
        alert("Betragfelder müssen Zahlen sein!");
        return false;
    }
    return true;
}


/** Writes the current date and time into the header's date/time box. */
function updateDateTime() {
    let date = document.getElementById("date_time");
    let dateActuelle = new Date();

    let formattedDate = dateActuelle.toLocaleDateString(); // Datum ohne Zeit
    let formattedTime = dateActuelle.toLocaleTimeString(); // Uhrzeit mit laufenden Sekunden
    date.innerHTML = `${formattedDate} ${formattedTime}`;
}
setInterval(updateDateTime, 1000);


document.addEventListener("DOMContentLoaded", () => {
    init();
});
