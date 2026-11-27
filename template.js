/**
 * Escapes text for safe use inside HTML content and attribute values.
 * Needed because values come from user input and scanned QR codes.
 * @param {any} value - Value to escape (null/undefined become "").
 * @returns {string} Escaped text.
 */
function escapeHtml(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, (char) => map[char]);
}

/**
 * Builds a read-only detail row (label + value) for a client card.
 * @param {string} label - Row label.
 * @param {any} value - Row value (escaped).
 * @returns {string} Row HTML.
 */
function buildDetailRow(label, value) {
  return `
    <div class="client-card__row">
      <span class="client-card__label">${label}</span>
      <span class="client-card__value">${escapeHtml(value)}</span>
    </div>`;
}

/**
 * Builds the "Rechnungssteller" row, or nothing if the creditor is unknown.
 * @param {object} client - Client with optional creditorName.
 * @returns {string} Row HTML or "".
 */
function buildCreditorRow(client) {
  return client.creditorName ? buildDetailRow("Rechnungssteller", client.creditorName) : "";
}

/**
 * Builds an editable input row (label + input) for a client card in edit mode.
 * @param {string} label - Field label.
 * @param {string} inputId - Input id.
 * @param {any} value - Current value (escaped).
 * @param {string} [type="text"] - Input type.
 * @returns {string} Field HTML.
 */
function buildEditableField(label, inputId, value, type = "text") {
  return `
    <div class="client-card__field">
      <label class="client-form__label" for="${inputId}">${label}</label>
      <input id="${inputId}" type="${type}" value="${escapeHtml(value)}" class="client-card__input">
    </div>`;
}

/** Builds a single action button for a client card. */
function buildActionButton(label, onClickCall, variant = "neutral") {
  return `<button type="button" onclick="${onClickCall}" class="btn btn--${variant}">${label}</button>`;
}

/** Builds the Save/Cancel button pair shown while a card is in edit mode. */
function buildEditActions(listName, index) {
  return `
    <div class="client-card__actions">
      ${buildActionButton("Speichern", `saveEdit('${listName}', ${index})`, "primary")}
      ${buildActionButton("Abbrechen", `cancelEdit('${listName}', ${index})`, "neutral")}
    </div>`;
}

/** Builds the "Bearbeiten" button that switches a card into edit mode. */
function buildEditToggleButton(listName, index, clientName) {
  const onClickCall = `toggleEdit('${listName}', ${index})`;
  const label = `Bearbeiten (${escapeHtml(clientName)})`;
  return buildActionButton(label, onClickCall, "neutral");
}

/**
 * Builds the QR-photo buttons of a card: show + replace if a photo exists, otherwise capture.
 * @param {object} client - Client with id and optional hasQrPhoto flag.
 * @returns {string} Button HTML (empty if the client has no id).
 */
function buildPhotoButtons(client) {
  if (!client.id) return "";
  if (!client.hasQrPhoto) {
    return buildActionButton("QR-Foto aufnehmen", `captureQrPhoto('${client.id}')`, "neutral");
  }
  return `
    ${buildActionButton("QR anzeigen", `showQrPhoto('${client.id}')`, "primary")}
    ${buildActionButton("Foto ersetzen", `captureQrPhoto('${client.id}')`, "neutral")}`;
}

/** Renders the form for creating a new client. */
function getRandomClientTemplate() {
  return `
    <fieldset class="client-form">
      <legend class="client-form__legend">Neuer Klient</legend>
      <button type="button" onclick="openScanner()" aria-haspopup="dialog" class="btn btn--neutral">
        QR-Rechnung scannen
      </button>
      <div class="client-form__group">
        <label for="name_of_client" class="client-form__label">Name of client:</label>
        <select id="name_of_client" class="client-form__input">
          <option value="" disabled selected>Bitte wählen</option>
          <option value="Andreas Kissner">Andreas Kissner</option>
          <option value="Leila Kissner">Leila Kissner</option>
        </select>
      </div>
      <div class="client-form__group">
        <label for="creditor_name" class="client-form__label">Rechnungssteller (Arzt, Praxis …):</label>
        <input id="creditor_name" type="text" placeholder="z. B. Praxis Dr. Muster" class="client-form__input">
      </div>
      <div class="client-form__group">
        <label for="received_facture" class="client-form__label">Rechnung erhalten am:</label>
        <input type="date" id="received_facture" class="client-form__input">
      </div>
      <div class="client-form__group">
        <label for="due_facture" class="client-form__label">Höhe der Rechnung:</label>
        <input id="due_facture" type="text" placeholder="Betrag der Rechnung" class="client-form__input">
      </div>
      <div class="client-form__group">
        <label for="date_for_paying" class="client-form__label">Zahlbar bis:</label>
        <input type="date" id="date_for_paying" class="client-form__input">
      </div>
      <p id="duplicate_warning" class="client-form__warning" role="alert" hidden></p>
      ${buildActionButton("Als offen anlegen", "moveClientInClient()", "primary")}
    </fieldset>`;
}

/**
 * Returns today's date in local time as "YYYY-MM-DD" (format of <input type="date">).
 * Uses local time on purpose – toISOString() would give yesterday's date shortly after midnight.
 * @returns {string} Today's date, e.g. "2026-11-27".
 */
function getTodayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Renders the read-only body of a "not paying" client card. */
function buildNotPayingView(notPaying, notPayingIndex) {
  return `
    ${buildDetailRow("Name of client", notPaying.clientName)}
    ${buildCreditorRow(notPaying)}
    ${buildDetailRow("Rechnung erhalten am", notPaying.amountDue)}
    ${buildDetailRow("Höhe der Rechnung", `${notPaying.amountReceived} CHF`)}
    ${buildDetailRow("Zahlbar bis", notPaying.dueDate)}
    <div class="client-card__field">
      <label class="client-form__label" for="is_paying_${notPayingIndex}">Bezahlt am:</label>
      <input type="date" id="is_paying_${notPayingIndex}" value="${getTodayIsoDate()}" class="client-card__input">
    </div>
    <div class="client-card__actions">
      ${buildActionButton("Marked as payed", `moveToPaying(${notPayingIndex})`, "primary")}
      ${buildEditToggleButton("notPaying", notPayingIndex, notPaying.clientName)}
      ${buildPhotoButtons(notPaying)}
    </div>`;
}

/** Renders the editable body of a "not paying" client card. */
function buildNotPayingEdit(notPaying, notPayingIndex) {
  const prefix = `edit_notPaying_${notPayingIndex}`;
  return `
    ${buildEditableField("Name of client", `${prefix}_clientName`, notPaying.clientName)}
    ${buildEditableField("Rechnungssteller", `${prefix}_creditorName`, notPaying.creditorName)}
    ${buildEditableField("Rechnung erhalten am", `${prefix}_amountDue`, notPaying.amountDue, "date")}
    ${buildEditableField("Höhe der Rechnung", `${prefix}_amountReceived`, notPaying.amountReceived)}
    ${buildEditableField("Zahlbar bis", `${prefix}_dueDate`, notPaying.dueDate, "date")}
    ${buildEditActions("notPaying", notPayingIndex)}`;
}

/** Renders a single "not paying" client card, in view or edit mode. */
function getRandomClientFieldNotPaying(notPaying, notPayingIndex) {
  const body = isEditing("notPaying", notPayingIndex)
    ? buildNotPayingEdit(notPaying, notPayingIndex)
    : buildNotPayingView(notPaying, notPayingIndex);
  return `<article class="client-card client-card--not-paying">${body}</article>`;
}

/** Renders the read-only body of a "paid" client card. */
function buildPaidView(isAllPaying, ispayedIndex) {
  return `
    ${buildDetailRow("Client name", isAllPaying.clientName)}
    ${buildCreditorRow(isAllPaying)}
    ${buildDetailRow("Invoice received on", isAllPaying.amountDue)}
    ${buildDetailRow("Invoice amount", `${isAllPaying.amountReceived} CHF`)}
    ${buildDetailRow("Due date", isAllPaying.dueDate)}
    ${buildDetailRow("Paid on", isAllPaying.isPaying)}
    <div class="client-card__actions">
      ${buildActionButton("Move to Trash", `moveToTrash(${ispayedIndex})`, "danger")}
      ${buildActionButton("Move to Archiv", `moveToArchiv(${ispayedIndex})`, "neutral")}
      ${buildEditToggleButton("paid", ispayedIndex, isAllPaying.clientName)}
      ${buildPhotoButtons(isAllPaying)}
    </div>`;
}

/** Renders the editable body of a "paid" client card. */
function buildPaidEdit(isAllPaying, ispayedIndex) {
  const prefix = `edit_paid_${ispayedIndex}`;
  return `
    ${buildEditableField("Client name", `${prefix}_clientName`, isAllPaying.clientName)}
    ${buildEditableField("Rechnungssteller", `${prefix}_creditorName`, isAllPaying.creditorName)}
    ${buildEditableField("Invoice received on", `${prefix}_amountDue`, isAllPaying.amountDue, "date")}
    ${buildEditableField("Invoice amount", `${prefix}_amountReceived`, isAllPaying.amountReceived)}
    ${buildEditableField("Due date", `${prefix}_dueDate`, isAllPaying.dueDate, "date")}
    ${buildEditableField("Paid on", `${prefix}_isPaying`, isAllPaying.isPaying, "date")}
    ${buildEditActions("paid", ispayedIndex)}`;
}

/** Renders a single "paid" client card, in view or edit mode. */
function getRandomPaymentComplete(isAllPaying, ispayedIndex) {
  const body = isEditing("paid", ispayedIndex)
    ? buildPaidEdit(isAllPaying, ispayedIndex)
    : buildPaidView(isAllPaying, ispayedIndex);
  return `<article class="client-card client-card--paid">${body}</article>`;
}

/** Renders the read-only body of a "trash" client card. */
function buildTrashView(trashClientItem, trashIndex) {
  return `
    ${buildDetailRow("Client name", trashClientItem.clientName)}
    ${buildCreditorRow(trashClientItem)}
    ${buildDetailRow("Invoice received on", trashClientItem.amountDue)}
    ${buildDetailRow("Invoice amount", `${trashClientItem.amountReceived} CHF`)}
    ${buildDetailRow("Due date", trashClientItem.dueDate)}
    ${buildDetailRow("Paid on", trashClientItem.isPaying)}
    <div class="client-card__actions">
      ${buildActionButton("Move to Archiv", `moveFromTrashToArchiv(${trashIndex})`, "neutral")}
      ${buildActionButton("Move back to paid", `moveFromTrashtoPaid(${trashIndex})`, "primary")}
      ${buildActionButton("Endgültig löschen", `deleteFromTrash(${trashIndex})`, "danger")}
      ${buildEditToggleButton("trash", trashIndex, trashClientItem.clientName)}
      ${buildPhotoButtons(trashClientItem)}
    </div>`;
}

/** Renders the editable body of a "trash" client card. */
function buildTrashEdit(trashClientItem, trashIndex) {
  const prefix = `edit_trash_${trashIndex}`;
  return `
    ${buildEditableField("Client name", `${prefix}_clientName`, trashClientItem.clientName)}
    ${buildEditableField("Rechnungssteller", `${prefix}_creditorName`, trashClientItem.creditorName)}
    ${buildEditableField("Invoice received on", `${prefix}_amountDue`, trashClientItem.amountDue, "date")}
    ${buildEditableField("Invoice amount", `${prefix}_amountReceived`, trashClientItem.amountReceived)}
    ${buildEditableField("Due date", `${prefix}_dueDate`, trashClientItem.dueDate, "date")}
    ${buildEditableField("Paid on", `${prefix}_isPaying`, trashClientItem.isPaying, "date")}
    ${buildEditActions("trash", trashIndex)}`;
}

/** Renders a single "trash" client card, in view or edit mode. */
function getTrashRandomTemplate(trashClientItem, trashIndex) {
  const body = isEditing("trash", trashIndex)
    ? buildTrashEdit(trashClientItem, trashIndex)
    : buildTrashView(trashClientItem, trashIndex);
  return `<article class="client-card client-card--trash">${body}</article>`;
}

/** Renders the read-only body of an "archiv" client card. */
function buildArchivView(archievClientItem, archivIndex) {
  return `
    ${buildDetailRow("Client name", archievClientItem.clientName)}
    ${buildCreditorRow(archievClientItem)}
    ${buildDetailRow("Invoice received on", archievClientItem.amountDue)}
    ${buildDetailRow("Invoice amount", `${archievClientItem.amountReceived} CHF`)}
    ${buildDetailRow("Due date", archievClientItem.dueDate)}
    ${buildDetailRow("Paid on", archievClientItem.isPaying)}
    <div class="client-card__actions">
      ${buildActionButton("Move back to Trash", `moveFromArchivToTrash(${archivIndex})`, "neutral")}
      ${buildActionButton("Move back to paid", `moveFromArchivToPayed(${archivIndex})`, "primary")}
      ${buildActionButton("Endgültig löschen", `deleteFromArchiv(${archivIndex})`, "danger")}
      ${buildEditToggleButton("archiv", archivIndex, archievClientItem.clientName)}
      ${buildPhotoButtons(archievClientItem)}
    </div>`;
}

/** Renders the editable body of an "archiv" client card. */
function buildArchivEdit(archievClientItem, archivIndex) {
  const prefix = `edit_archiv_${archivIndex}`;
  return `
    ${buildEditableField("Client name", `${prefix}_clientName`, archievClientItem.clientName)}
    ${buildEditableField("Rechnungssteller", `${prefix}_creditorName`, archievClientItem.creditorName)}
    ${buildEditableField("Invoice received on", `${prefix}_amountDue`, archievClientItem.amountDue, "date")}
    ${buildEditableField("Invoice amount", `${prefix}_amountReceived`, archievClientItem.amountReceived)}
    ${buildEditableField("Due date", `${prefix}_dueDate`, archievClientItem.dueDate, "date")}
    ${buildEditableField("Paid on", `${prefix}_isPaying`, archievClientItem.isPaying, "date")}
    ${buildEditActions("archiv", archivIndex)}`;
}

/** Renders a single "archiv" client card, in view or edit mode. */
function getArchivRandomTemplate(archievClientItem, archivIndex) {
  const body = isEditing("archiv", archivIndex)
    ? buildArchivEdit(archievClientItem, archivIndex)
    : buildArchivView(archievClientItem, archivIndex);
  return `<article class="client-card client-card--archiv">${body}</article>`;
}
