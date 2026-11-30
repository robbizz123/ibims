// ProgrammeList.jsx: the Programmes page. Lists every programme with its dates, status and
// participation totals. Every role can view it; only administrators and programme officers
// see the "New programme" button.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when the page opens
import { Link } from "react-router-dom"; // a link that does not reload the whole page
import api from "../api"; // our shared connection to the back end
import { useAuth } from "../AuthContext"; // tells us who is signed in
import Topbar from "../components/Topbar"; // the navy bar at the top
import { formatDate } from "../utils"; // turns 2026-01-12 into 12 Jan 2026

const FILTERS = [ // the status filter choices; an empty value means "no filter"
    { value: "", label: "All" },
    { value: "ACTIVE", label: "Active" },
    { value: "CLOSED", label: "Closed" },
]; // end of FILTERS

// Writes a programme's dates, for example "12 Jan 2026 to 4 Dec 2026".
function dateRange(p) { // p = one programme from the server
    return p.endDate // does it have an end date?
        ? `${formatDate(p.startDate)} to ${formatDate(p.endDate)}` // yes: show both dates
        : `From ${formatDate(p.startDate)} (no end date)`; // no: show only the start
} // end of dateRange

export default function ProgrammeList() { // the page component
    const { user } = useAuth(); // who is signed in
    const canManage = user.role === "ADMINISTRATOR" || user.role === "PROGRAMME_OFFICER"; // may this role create programmes?

    const [status, setStatus] = useState(""); // the selected status filter
    const [result, setResult] = useState({ key: null, items: [], error: false }); // the latest answer; "key" says which filter it is for
    const loading = result.key !== status; // if the stored answer is for a different filter, we are still waiting

    useEffect(() => { // runs when the page opens and whenever the filter changes
        let cancelled = false; // becomes true if the person leaves or changes the filter first
        api // use our shared connection
            .get("/api/programmes", { params: { status: status || undefined } }) // ask for programmes (undefined means "leave it out")
            .then((res) => { // runs when the server answers
                if (!cancelled) setResult({ key: status, items: res.data, error: false }); // keep the list
            }) // end of the success handler
            .catch(() => { // runs when the request fails
                if (!cancelled) setResult({ key: status, items: [], error: true }); // remember the failure
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, [status]); // run again when the filter changes

    return ( // draw the page
        <>
            {/* the navy bar */}
            <Topbar />
            {/* the main area */}
            <main className="page">
                {/* the heading, with the New programme button on the right for roles that may create */}
                <div className="page-head d-flex justify-content-between align-items-end flex-wrap gap-2">
                    <div>
                        <h2>Programmes</h2>
                        <p>Programmes run by the foundation and who takes part in them.</p>
                    </div>
                    {canManage && (
                        <Link to="/programmes/new" className="btn-brand">
                            New programme
                        </Link>
                    )}
                </div>

                {/* the status filter tabs */}
                <div className="tabs">
                    {FILTERS.map((f) => (
                        <button
                            key={f.value}
                            className={`tab ${status === f.value ? "active" : ""}`}
                            onClick={() => setStatus(f.value)}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                {/* an error message if the server could not be reached */}
                {!loading && result.error && (
                    <div className="msg error" role="alert">
                        Could not load programmes. Is the back end running?
                    </div>
                )}

                {/* while waiting show a message; afterwards show the table */}
                {loading ? (
                    <p>Loading programmes...</p>
                ) : (
                    <div className="table-wrap">
                        <table className="table table-hover align-middle">
                            <thead>
                            <tr>
                                <th>Programme</th>
                                <th>Dates</th>
                                <th>Status</th>
                                <th>Active</th>
                                <th>Completed</th>
                                <th>Withdrawn</th>
                                <th></th>
                            </tr>
                            </thead>
                            <tbody>
                            {/* nothing to show */}
                            {result.items.length === 0 && !result.error && (
                                <tr>
                                    <td colSpan={7} className="text-center text-muted py-4">
                                        No programmes yet.
                                    </td>
                                </tr>
                            )}
                            {/* one row per programme */}
                            {result.items.map((p) => (
                                <tr key={p.programmeId}>
                                    <td>{p.name}</td>
                                    <td>{dateRange(p)}</td>
                                    <td>
                                        <span className={`badge-status ${p.status.toLowerCase()}`}>{p.status}</span>
                                    </td>
                                    <td>{p.activeCount}</td>
                                    <td>{p.completedCount}</td>
                                    <td>{p.withdrawnCount}</td>
                                    <td>
                                        <Link to={`/programmes/${p.programmeId}`} className="btn-brand">
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>
        </>
    ); // end of the page
} // end of ProgrammeList