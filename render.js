/** Currently selected person filter: "all", "Andreas Kissner" or "Leila Kissner". */
let currentPersonFilter = "all";

/** Current free-text search term (lower case, trimmed). */
let currentSearchTerm = "";

/** Client fields that the free-text search looks at. */
const SEARCH_FIELDS = ["clientName", "creditorName", "amountReceived", "dueDate", "amountDue", "isPaying", "reference"];

/**
 * Checks whether a client matches the person filter and the search term.
 * (Name kept for compatibility with the existing render loops.)
 * @param {object} client - Client to check.
 * @returns {boolean} True if the client should be shown.
 */
function matchesPersonFilter(client) {
  const personOk = currentPersonFilter === "all" || client.clientName === currentPersonFilter;
  return personOk && matchesSearch(client);
}

/**
 * Checks whether any searchable field of a client contains the current search term.
 * @param {object} client - Client to check.
 * @returns {boolean} True if there is no search term or a field matches.
 */
function matchesSearch(client) {
  if (!currentSearchTerm) return true;
  return SEARCH_FIELDS.some((key) => String(client[key] ?? "").toLowerCase().includes(currentSearchTerm));
}

/**
 * Applies the text of the search field and re-renders every list.
 * @returns {void}
 */
function applySearch() {
  const input = document.getElementById("search_field");
  currentSearchTerm = input ? input.value.trim().toLowerCase() : "";
  renderAllLists();
}

/**
 * Wires the search field (live while typing) and the search button.
 * @returns {void}
 */
function initSearch() {
  const input = document.getElementById("search_field");
  const button = document.getElementById("submit_search");
  if (!input || !button) return console.error("Suchfeld oder Such-Button fehlt.");
  input.addEventListener("input", applySearch);
  button.addEventListener("click", applySearch);
}

document.addEventListener("DOMContentLoaded", initSearch);

/** Applies a new person filter and re-renders every list. */
function setPersonFilter(value) {
  currentPersonFilter = value;
  renderClientNotPaying();
  renderCompletedPayment();
  renderTrashClient();
  renderArchivClient();
}

/** Renders the "new client" creation form into the #client container. */
function renderClient() {
  let clientField = document.getElementById("client");
  clientField.innerHTML = getRandomClientTemplate();
}

/** Renders the heading and all "not paying" client cards. */
function renderClientNotPaying() {
  let container = document.getElementById("client_not_paying");
  container.innerHTML = `<h2 id="not_paying_heading" class="section__title">Not Paying</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < notPayingClients.length; index++) {
    if (!matchesPersonFilter(notPayingClients[index])) continue;
    grid.innerHTML += getRandomClientFieldNotPaying(notPayingClients[index], index);
  }
}

/** Renders the heading and all "paid" client cards. */
function renderCompletedPayment() {
  let container = document.getElementById("completed_payment");
  container.innerHTML = `<h2 id="paid_heading" class="section__title">Paid</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < paymentCompleteClients.length; index++) {
    if (!matchesPersonFilter(paymentCompleteClients[index])) continue;
    grid.innerHTML += getRandomPaymentComplete(paymentCompleteClients[index], index);
  }
}

/** Renders the heading and all "trash" client cards. */
function renderTrashClient() {
  let container = document.getElementById("client_delete");
  container.innerHTML = `<h2 id="trash_heading" class="section__title">Trash</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < trashClients.length; index++) {
    if (!matchesPersonFilter(trashClients[index])) continue;
    grid.innerHTML += getTrashRandomTemplate(trashClients[index], index);
  }
}

/** Renders the heading and all "archiv" client cards. */
function renderArchivClient() {
  let container = document.getElementById("client_archiv");
  container.innerHTML = `<h2 id="archiv_heading" class="section__title">Archiv 🗃️</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < archivClients.length; index++) {
    if (!matchesPersonFilter(archivClients[index])) continue;
    grid.innerHTML += getArchivRandomTemplate(archivClients[index], index);
  }
}
