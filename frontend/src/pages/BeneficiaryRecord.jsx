// BeneficiaryRecord.jsx: opens ONE beneficiary's full record and support history.
// The server decides which fields this role may see. Fields a role may not see are
// simply NOT shown at all: no empty rows and no "restricted" labels.

import { useEffect, useState } from "react"; // useEffect runs code when the page opens; useState remembers values
import { Link, useNavigate, useParams } from "react-router-dom"; // Link = a link; useNavigate moves between pages; useParams reads the {id} from the address
import api from "../api"; // our shared connection to the back end (it sends the login cookie)
import Topbar from "../components/Topbar"; // the navy bar at the top of every signed-in page

// Turns a date such as "2012-05-14" into "14 May 2012".
function formatDate(value) { // "value" is the date text sent by the server
    if (!value) return ""; // no date: return nothing instead of crashing
    return new Date(`${value}T00:00:00`) // T00:00:00 makes the browser read it as local midnight, so the day never shifts
        .toLocaleDateString("en-KE", { dateStyle: "medium" }); // writes it in the Kenyan style, for example 14 May 2012
} // end of formatDate

// Turns a stored date and time into something readable, for example "8 Nov 2026, 10:30".
function formatDateTime(value) { // "value" is the date-and-time text sent by the server
    if (!value) return ""; // no value: return nothing instead of crashing
    return new Date(value) // turn the text into a real date object
        .toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }); // write both the date and the time in a short form
} // end of formatDateTime

// One line of the details list: a label on the left and its value on the right.
function Row({ label, children }) { // "label" is the left text; "children" is whatever is placed between the tags
    return ( // what this small component draws
        <>
            {/* a fragment (the empty tags) groups the two elements without adding an extra box */}
            {/* the label, for example "Phone" */}
            <dt>{label}</dt>
            {/* the value, which comes from between the Row tags */}
            <dd>{children}</dd>
        </>
    ); // end of the return
} // end of Row

export default function BeneficiaryRecord() { // the page component, available to App.jsx
    const { id } = useParams(); // the record number taken from the address /beneficiaries/:id
    const navigate = useNavigate(); // lets the Back button move to the previous page

    // The answer from the server, together with the id it belongs to.
    const [state, setState] = useState({ id: null, data: null, error: "" }); // starts empty
    const loading = state.id !== id; // if the stored answer is for a different record, we are still waiting

    // Load the record when the page opens or when the id changes.
    useEffect(() => { // runs after the page appears
        let cancelled = false; // becomes true if the person leaves before the server answers

        api // use our shared connection
            .get(`/api/beneficiaries/${id}`) // ask the server for this record
            .then((res) => { // runs when the server answers successfully
                if (!cancelled) setState({ id, data: res.data, error: "" }); // store the answer, unless the page was left
            }) // end of the success handler
            .catch((err) => { // runs when the request fails
                if (!cancelled) { // only update the screen if the page is still open
                    setState({ // store an error message instead of data
                        id, // remember which record this error belongs to
                        data: null, // there is no data to show
                        error: // choose the message according to the kind of failure
                            err.response?.status === 404 // 404 means the server has no such record
                                ? "This beneficiary was not found." // the friendly message for a missing record
                                : "Could not load this record. Is the back end running?", // the message for any other failure
                    }); // end of setState
                } // end of the "page still open" check
            }); // end of the failure handler

        return () => { // the clean-up function, run when the page closes or the id changes
            cancelled = true; // stop any late answer from updating the screen
        }; // end of the clean-up function
    }, [id]); // run this effect again whenever the id changes

    // While the record is loading, show a short message.
    if (loading) { // the answer has not arrived yet
        return ( // draw the waiting page
            <>
                {/* the navy bar stays visible while waiting */}
                <Topbar />
                {/* the main area of the page */}
                <main className="page">
                    {/* a simple waiting message */}
                    <p>Loading record...</p>
                </main>
            </>
        ); // end of the waiting page
    } // end of the loading check

    // If something went wrong, show the message and a Back button.
    if (state.error) { // an error message was stored
        return ( // draw the error page
            <>
                {/* the navy bar */}
                <Topbar />
                {/* the main area of the page */}
                <main className="page">
                    {/* the amber error box with the message */}
                    <div className="msg error" role="alert">
                        {state.error}
                    </div>
                    {/* a Back button that returns to the previous page */}
                    <button className="btn-outline" onClick={() => navigate(-1)}>
                        Back
                    </button>
                </main>
            </>
        ); // end of the error page
    } // end of the error check

    // Take the pieces out of the server's answer.
    const { beneficiary: b, registeredBy, restricted, supportHistory } = state.data; // "b" is the beneficiary; "restricted" is true for management

    return ( // draw the record page
        <>
            {/* the navy bar */}
            <Topbar />
            {/* the main area of the page */}
            <main className="page">
                {/* the heading block: name and number */}
                <div className="page-head">
                    {/* the beneficiary's full name */}
                    <h2>
                        {b.firstName} {b.lastName}
                    </h2>
                    {/* the beneficiary number under the name */}
                    <p>{b.beneficiaryNumber}</p>
                </div>

                {/* the details card */}
                <div className="detail-card">
                    {/* the card's heading */}
                    <h3>Details</h3>
                    {/* a "definition list": each label has its value beside it */}
                    <dl className="detail-grid">
                        {/* the unique number */}
                        <Row label="Beneficiary number">{b.beneficiaryNumber}</Row>
                        {/* the full name */}
                        <Row label="Full name">
                            {b.firstName} {b.lastName}
                        </Row>
                        {/* the date of birth: every role that can open a record may see it */}
                        <Row label="Date of birth">{formatDate(b.dateOfBirth)}</Row>
                        {/* the gender */}
                        <Row label="Gender">{b.gender}</Row>
                        {/* the phone row exists only for roles allowed to see contact details */}
                        {!restricted && <Row label="Phone">{b.phone}</Row>}
                        {/* the email row exists only for those roles too; an empty email says "Not provided" */}
                        {!restricted && (
                            <Row label="Email">{b.email || <span className="text-muted">Not provided</span>}</Row>
                        )}
                        {/* the location */}
                        <Row label="Location">{b.location}</Row>
                        {/* the status, shown as a coloured badge */}
                        <Row label="Status">
                            <span className={`badge-status ${b.status.toLowerCase()}`}>{b.status}</span>
                        </Row>
                        {/* which staff member registered the record: hidden from management */}
                        {!restricted && <Row label="Registered by">{registeredBy}</Row>}
                        {/* when the record was created */}
                        <Row label="Registered on">{formatDateTime(b.createdAt)}</Row>
                    </dl>
                </div>

                {/* the support history card: programme participation, filled in once Programme Tracking exists */}
                <div className="detail-card">
                    {/* the card's heading */}
                    <h3>Support history</h3>
                    {/* show a message when the list is empty, otherwise the entries */}
                    {supportHistory.length === 0 ? (
                        <p className="text-muted" style={{ margin: 0 }}>
                            No support history recorded yet.
                        </p>
                    ) : (
                        /* a scrolling box so the table fits on small screens */
                        <div className="table-wrap">
                            {/* the history table: one row per program the beneficiary joined */}
                            <table className="table align-middle mb-0">
                                <thead>
                        <tr>
                            <th>Programme</th>
                            <th>Enrolled</th>
                            <th>Status</th>
                            <th>Since</th>
                        </tr>
                        </thead>
                        <tbody>
                        {/* one row per enrolment; "key" helps React track each row */}
                        {supportHistory.map((item) => (
                            <tr key={item.enrolmentId}>
                                {/* the programme name links to the programme's own page */}
                                <td>
                                    <Link to={`/programmes/${item.programmeId}`}>{item.programmeName}</Link>
                                </td>
                                {/* the day they joined, written like "12 Jan 2026" */}
                                <td>{formatDate(item.enrolmentDate)}</td>
                                {/* the status as a coloured badge; the lower-case text becomes the CSS class */}
                                <td>
                                    <span className={`badge-status ${item.status.toLowerCase()}`}>{item.status}</span>
                                </td>
                                {/* the day the current status began */}
                                <td>{formatDate(item.statusDate)}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>)}

                {/* a Back button that returns to the search results */}
                <button className="btn-outline" onClick={() => navigate(-1)}>
                    Back to results
                </button>
                </div>
            </main>
        </>
    );}