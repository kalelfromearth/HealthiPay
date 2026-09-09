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
    grid.innerHTML += getRandomClientFieldNotPaying(notPayingClients[index], index);
  }
}

/** Renders the heading and all "paid" client cards. */
function renderCompletedPayment() {
  let container = document.getElementById("completed_payment");
  container.innerHTML = `<h2 id="paid_heading" class="section__title">Paid</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < paymentCompleteClients.length; index++) {
    grid.innerHTML += getRandomPaymentComplete(paymentCompleteClients[index], index);
  }
}

/** Renders the heading and all "trash" client cards. */
function renderTrashClient() {
  let container = document.getElementById("client_delete");
  container.innerHTML = `<h2 id="trash_heading" class="section__title">Trash</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < trashClients.length; index++) {
    grid.innerHTML += getTrashRandomTemplate(trashClients[index], index);
  }
}

/** Renders the heading and all "archiv" client cards. */
function renderArchivClient() {
  let container = document.getElementById("client_archiv");
  container.innerHTML = `<h2 id="archiv_heading" class="section__title">Archiv 🗃️</h2><div class="card-grid"></div>`;
  let grid = container.querySelector(".card-grid");
  for (let index = 0; index < archivClients.length; index++) {
    grid.innerHTML += getArchivRandomTemplate(archivClients[index], index);
  }
}
