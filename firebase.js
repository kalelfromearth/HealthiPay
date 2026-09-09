const BASE_URL = "https://myhealthipay-default-rtdb.europe-west1.firebasedatabase.app/";

/** Fetches JSON data from the given Firebase Realtime Database path. */
async function loadData(path ="") {
	let response = await fetch(BASE_URL + path +".json");
    return responseToJson = await response.json();
}

/** Sends a POST request with JSON data to the given Firebase path. */
async function postData(path="", data={}) {
    let response = await fetch(BASE_URL + path +".json",{
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
    return responseToJson = await response.json();
}

/** Sends a DELETE request to remove data at the given Firebase path. */
async function deleteData(path="") {
     let response = await fetch(BASE_URL + path +".json",{
        method: "DELETE"
    });
    return responseToJson = await response.json();
}

/** Sends a PUT request to overwrite JSON data at the given Firebase path. */
async function putData(path="", data={}) {
     let response = await fetch(BASE_URL + path +".json",{
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
    return responseToJson = await response.json();
}