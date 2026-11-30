// utils.js: small helper functions that several pages share.

// firstName("Robert Ndege") returns "Robert".
export function firstName(fullName) { // fullName = the whole name as stored
    const first = (fullName || "").trim().split(/\s+/)[0]; // (fullName || "") guards a missing name; trim() removes outer spaces; split(/\s+/) cuts at spaces; [0] takes the first word
    if (!first) return ""; // there is no name at all: return empty text instead of crashing
    return first.charAt(0).toUpperCase() + first.slice(1); // capital first letter, the rest exactly as typed
} // end of firstName

// Turns a date such as "2026-01-12" into "12 Jan 2026". Returns "" when there is no date.
export function formatDate(value) { // value = the date text sent by the server
    if (!value) return ""; // no date: show nothing instead of crashing
    return new Date(`${value}T00:00:00`) // read it as local midnight so the day never shifts
        .toLocaleDateString("en-KE", { dateStyle: "medium" }); // write it in the Kenyan style
} // end of formatDate

// Today's date as yyyy-mm-dd in the person's own time zone (the format a date box expects).
export function todayLocal() { // takes no input
    const d = new Date(); // the current date and time
    const month = String(d.getMonth() + 1).padStart(2, "0"); // month 01-12 (JavaScript counts months from 0)
    const day = String(d.getDate()).padStart(2, "0"); // day 01-31, with a leading zero if needed
    return `${d.getFullYear()}-${month}-${day}`; // join the parts with dashes
} // end of todayLocal