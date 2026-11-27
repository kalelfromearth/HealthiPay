const BASE_URL = "https://myhealthipay-default-rtdb.europe-west1.firebasedatabase.app/";

/**
 * Sends a request to the given Firebase path and returns the parsed JSON.
 * @param {string} path - Database path without ".json".
 * @param {RequestInit} [options] - Fetch options (method, headers, body).
 * @returns {Promise<any>} Parsed JSON response.
 * @throws {Error} If the network fails or the server responds with a non-2xx status.
 */
async function requestFirebase(path, options = {}) {
    const response = await fetch(BASE_URL + path + ".json", options);
    if (!response.ok) {
        throw new Error(`Firebase ${options.method || "GET"} ${path} failed: ${response.status}`);
    }
    return response.json();
}

/**
 * Builds fetch options for a JSON request.
 * @param {string} method - HTTP method (POST, PUT).
 * @param {any} data - Data to serialize as JSON body.
 * @returns {RequestInit} Fetch options.
 */
function buildJsonOptions(method, data) {
    return {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    };
}

/**
 * Fetches JSON data from the given Firebase Realtime Database path.
 * @param {string} [path=""] - Database path.
 * @returns {Promise<any>} Stored data or null.
 */
async function loadData(path = "") {
    return requestFirebase(path);
}

/**
 * Sends a POST request with JSON data to the given Firebase path.
 * @param {string} [path=""] - Database path.
 * @param {any} [data={}] - Data to append.
 * @returns {Promise<any>} Firebase response (generated key).
 */
async function postData(path = "", data = {}) {
    return requestFirebase(path, buildJsonOptions("POST", data));
}

/**
 * Sends a DELETE request to remove data at the given Firebase path.
 * @param {string} [path=""] - Database path.
 * @returns {Promise<any>} Firebase response (null on success).
 */
async function deleteData(path = "") {
    return requestFirebase(path, { method: "DELETE" });
}

/**
 * Sends a PUT request to overwrite JSON data at the given Firebase path.
 * @param {string} [path=""] - Database path.
 * @param {any} [data={}] - Data to store.
 * @returns {Promise<any>} Stored data echoed by Firebase.
 */
async function putData(path = "", data = {}) {
    return requestFirebase(path, buildJsonOptions("PUT", data));
}
