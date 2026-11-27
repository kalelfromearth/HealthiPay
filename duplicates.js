/** Lists that are searched for duplicates, with their display label. */
const DUPLICATE_SOURCES = [
  { label: "Not Paying", getList: () => notPayingClients },
  { label: "Paid", getList: () => paymentCompleteClients },
  { label: "Trash", getList: () => trashClients },
  { label: "Archiv", getList: () => archivClients }
];

/**
 * Normalizes an amount for comparison ("123.4" and "123.40" are equal).
 * @param {string|number} value - Amount.
 * @returns {string} Amount with two decimals, or "" if not a number.
 */
function normalizeAmount(value) {
  const number = parseFloat(value);
  return Number.isNaN(number) ? "" : number.toFixed(2);
}

/**
 * Checks whether an existing client describes the same invoice as the candidate.
 * Primary: identical payment reference. Fallback (old entries without reference):
 * same amount, same due date and same person or same creditor.
 * @param {object} client - Existing client.
 * @param {object} candidate - Newly scanned or entered invoice.
 * @returns {boolean} True if it is most likely the same invoice.
 */
function isSameInvoice(client, candidate) {
  if (candidate.reference && client.reference) return candidate.reference === client.reference;
  const sameAmount = normalizeAmount(client.amountReceived) === normalizeAmount(candidate.amountReceived);
  const sameDue = Boolean(candidate.dueDate) && client.dueDate === candidate.dueDate;
  const samePerson = Boolean(candidate.clientName) && client.clientName === candidate.clientName;
  const sameCreditor = Boolean(candidate.creditorName) && client.creditorName === candidate.creditorName;
  return sameAmount && sameDue && (samePerson || sameCreditor);
}

/**
 * Searches all lists for an invoice that matches the candidate.
 * @param {object} candidate - Newly scanned or entered invoice.
 * @returns {{client: object, label: string}|null} First match with its list label, or null.
 */
function findDuplicateInvoice(candidate) {
  for (const source of DUPLICATE_SOURCES) {
    const client = source.getList().find((entry) => entry && isSameInvoice(entry, candidate));
    if (client) return { client, label: source.label };
  }
  return null;
}

/**
 * Builds a human readable warning for a found duplicate.
 * @param {{client: object, label: string}} duplicate - Found duplicate.
 * @returns {string} Warning text.
 */
function describeDuplicate(duplicate) {
  const { client, label } = duplicate;
  const paid = client.isPaying ? `, bezahlt am ${client.isPaying}` : "";
  return `Achtung: Diese Rechnung existiert bereits in „${label}“ (${client.amountReceived} CHF${paid}).`;
}

/**
 * Shows or clears the duplicate warning below the new-client form.
 * @param {{client: object, label: string}|null} duplicate - Found duplicate or null.
 * @returns {void}
 */
function showDuplicateWarning(duplicate) {
  const box = document.getElementById("duplicate_warning");
  if (!box) return;
  box.textContent = duplicate ? describeDuplicate(duplicate) : "";
  box.hidden = !duplicate;
}

/**
 * Asks for confirmation if the new invoice already exists.
 * @param {object} candidate - Invoice about to be created.
 * @returns {boolean} True if it may be created.
 */
function confirmIfDuplicate(candidate) {
  const duplicate = findDuplicateInvoice(candidate);
  if (!duplicate) return true;
  return confirm(`${describeDuplicate(duplicate)}\n\nTrotzdem anlegen?`);
}
