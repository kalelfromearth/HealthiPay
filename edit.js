/** Tracks which "listName-index" cards are currently in edit mode. */
const editingKeys = new Set();

/** Maps a list name to its underlying data array. */
function getArrayByListName(listName) {
  const arrays = {
    notPaying: notPayingClients,
    paid: paymentCompleteClients,
    trash: trashClients,
    archiv: archivClients
  };
  return arrays[listName];
}

/** Maps a list name to the render function responsible for its section. */
function getRenderByListName(listName) {
  const renderers = {
    notPaying: renderClientNotPaying,
    paid: renderCompletedPayment,
    trash: renderTrashClient,
    archiv: renderArchivClient
  };
  return renderers[listName];
}

/** Checks whether a given card is currently in edit mode. */
function isEditing(listName, index) {
  return editingKeys.has(`${listName}-${index}`);
}

/** Switches a card into (or out of) edit mode and re-renders its list. */
function toggleEdit(listName, index) {
  const key = `${listName}-${index}`;
  if (editingKeys.has(key)) {
    editingKeys.delete(key);
  } else {
    editingKeys.add(key);
  }
  getRenderByListName(listName)();
}

/** Discards an in-progress edit and returns the card to view mode. */
function cancelEdit(listName, index) {
  editingKeys.delete(`${listName}-${index}`);
  getRenderByListName(listName)();
}

/** Reads the edited input values for a card from the DOM. */
function readEditedFields(listName, index) {
  const prefix = `edit_${listName}_${index}`;
  return {
    clientName: getInputValue(`${prefix}_clientName`),
    creditorName: getInputValue(`${prefix}_creditorName`).trim(),
    amountDue: getInputValue(`${prefix}_amountDue`),
    amountReceived: getInputValue(`${prefix}_amountReceived`),
    dueDate: getInputValue(`${prefix}_dueDate`),
    isPaying: getInputValue(`${prefix}_isPaying`)
  };
}

/** Validates and persists the edited values for a card, then leaves edit mode. */
function saveEdit(listName, index) {
  const fields = readEditedFields(listName, index);
  if (!contollInputFields(fields.clientName, fields.amountDue, fields.amountReceived, fields.dueDate)) return;
  const client = getArrayByListName(listName)[index];
  Object.assign(client, fields, { isPaying: fields.isPaying || client.isPaying });
  editingKeys.delete(`${listName}-${index}`);
  updateAllViewsAndSave();
}
