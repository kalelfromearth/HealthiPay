/** Keyword groups used to classify a free-text status question. */
const STATUS_KEYWORDS = {
    nextDue: ["fällig", "nächste", "naechste"],
    openAmount: ["betrag", "summe", "offen"],
    openCount: ["wie viele", "anzahl"]
};

/** Checks whether the question contains any of the given keywords. */
function questionMatches(question, keywords) {
    return keywords.some(keyword => question.includes(keyword));
}

/** Finds the not-paying client with the earliest due date, if any. */
function findNextDueClient() {
    return notPayingClients.reduce((earliest, client) => {
        if (!client.dueDate) return earliest;
        if (!earliest || client.dueDate < earliest.dueDate) return client;
        return earliest;
    }, null);
}

/** Builds the answer text for "when is the next invoice due". */
function answerNextDue() {
    const client = findNextDueClient();
    if (!client) return "Keine offenen Rechnungen vorhanden.";
    return `Nächste Fälligkeit: ${client.clientName} am ${client.dueDate}.`;
}

/** Builds the answer text for the total open amount. */
function answerOpenAmount() {
    const total = notPayingClients.reduce((sum, client) => {
        return sum + (parseFloat(client.amountReceived) || 0);
    }, 0);
    return `Offener Gesamtbetrag: ${total.toFixed(2)} CHF.`;
}

/** Builds the answer text for how many invoices are still open. */
function answerOpenCount() {
    return `Offene Rechnungen: ${notPayingClients.length}.`;
}

/** Builds a full overview when no specific keyword matches. */
function answerOverview() {
    return [answerNextDue(), answerOpenAmount(), answerOpenCount()].join(" ");
}

/** Resolves a free-text status question to an answer string. */
function getStatusAnswer(question) {
    const normalized = question.trim().toLowerCase();
    if (questionMatches(normalized, STATUS_KEYWORDS.nextDue)) return answerNextDue();
    if (questionMatches(normalized, STATUS_KEYWORDS.openAmount)) return answerOpenAmount();
    if (questionMatches(normalized, STATUS_KEYWORDS.openCount)) return answerOpenCount();
    return answerOverview();
}

/** Reads the status question input, computes and displays the answer. */
function handleStatusAsk() {
    const input = document.getElementById("status_question");
    const output = document.getElementById("status_answer");
    output.textContent = getStatusAnswer(input.value);
}

document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("status_ask_btn");
    if (button) button.addEventListener("click", handleStatusAsk);
});
