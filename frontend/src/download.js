// download.js: downloads a file from the back end and saves it on the person's computer.
// The login cookie travels with the request, so only signed-in users can download.

import api from "./api"; // our shared connection to the back end (it sends the login cookie)

// path = the address to call; params = the filters; fileName = the name the file is saved as.
export async function downloadExcel(path, params, fileName) { // async: it waits for the server
    let response; // will hold the server's answer
    try { // attempt the request
        response = await api.get(path, { params, responseType: "blob" }); // "blob" means: expect a file, not text
    } catch (err) { // the request failed
        if (!err.response) { // no answer at all: the connection or server is down
            throw new Error("Could not reach the server. Check your connection and try again."); // a clear message
        } // end of the no-answer case
        let message = "Could not create the Excel file. Please try again."; // the default message
        try { // an error answer arrives as a blob too, so read its text
            const text = await err.response.data.text(); // turn the blob into text
            const json = JSON.parse(text); // turn the text into an object
            if (json.message) message = json.message; // use the server's own message
        } catch { // the answer was not readable as a message
            // keep the default message
        } // end of the message reading
        throw new Error(message); // pass the message on to the page
    } // end of try/catch

    const url = window.URL.createObjectURL(response.data); // a temporary address that points at the file in memory
    const link = document.createElement("a"); // an invisible link
    link.href = url; // point it at the file
    link.download = fileName; // tell the browser to save it under this name
    document.body.appendChild(link); // the link must be on the page to be clicked
    link.click(); // click it, which starts the download
    link.remove(); // remove the invisible link
    window.URL.revokeObjectURL(url); // free the memory
} // end of downloadExcel