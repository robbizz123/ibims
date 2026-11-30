// SearchBeneficiaries.jsx: the search page (Figure 18 in the proposal).
// A search box, a status filter and a programme filter, then a list of matching
// beneficiaries with a View button for each.
// The words, filters and page number live in the ADDRESS of the page, for example
// /beneficiaries?q=amina&programme=1, so a refresh keeps the search and the Back button
// from a record returns to the same results.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when something changes
import { Link, useSearchParams } from "react-router-dom"; // Link = a link; useSearchParams reads and changes the ?q=... part of the address
import api from "../api"; // our shared connection to the back end (it sends the login cookie)
import Topbar from "../components/Topbar"; // the navy bar at the top

const PAGE_SIZE = 10; // how many results to show per page

const STATUSES = [ // the choices in the status filter; an empty value means "no filter"
    { value: "", label: "All statuses" }, // no status filter
    { value: "ACTIVE", label: "Active" }, // only active records
    { value: "DEACTIVATED", label: "Deactivated" }, // only deactivated records
]; // end of STATUSES

export default function SearchBeneficiaries() { // the page component
    const [params, setParams] = useSearchParams(); // params = the current ?... values; setParams changes them

    const q = params.get("q") || ""; // the typed words ("" when missing)
    const status = params.get("status") || ""; // the status filter ("" when missing)
    const programmeId = params.get("programme") || ""; // the programme filter, as the programme's id ("" when missing)
    const page = Number(params.get("page")) || 0; // the page number; a missing or invalid value becomes 0

    const [text, setText] = useState(q); // what the person is typing right now
    const [programmes, setProgrammes] = useState([]); // the programmes shown in the filter drop-down
    const [result, setResult] = useState({ key: "", items: [], totalItems: 0, totalPages: 0, error: false, ms: 0 }); // the latest answer; "key" says which search it is for

    const key = `${q}|${status}|${programmeId}|${page}`; // a short description of the search currently asked for
    const loading = result.key !== key; // if the stored answer is for a different search, we are still waiting
    const hasFilters = Boolean(q || status || programmeId); // true when anything is being filtered

    // ----- Typing: wait 300 ms after the last keystroke, then copy the text into the address -----
    useEffect(() => { // runs whenever the typed text changes
        const timer = setTimeout(() => { // start a 300 ms countdown
            setParams( // change the address
                (previous) => { // previous = the current address values
                    if (text === (previous.get("q") || "")) return previous; // nothing changed: leave everything alone
                    const next = new URLSearchParams(previous); // a copy we can change
                    if (text) next.set("q", text); // store the typed words
                    else next.delete("q"); // or remove them when the box is empty
                    next.delete("page"); // a new search always starts on the first page
                    return next; // the new address values
                }, // end of the update function
                { replace: true } // do not add a browser-history entry for every pause
            ); // end of setParams
        }, 300); // end of the countdown
        return () => clearTimeout(timer); // typing again within 300 ms cancels the countdown
    }, [text, setParams]); // run again when the text changes

    // ----- Programmes: load the list once, for the filter drop-down -----
    useEffect(() => { // runs once when the page opens
        let cancelled = false; // becomes true if the person leaves first
        api // use our shared connection
            .get("/api/programmes") // ask for every programme
            .then((res) => { // runs when the server answers
                if (!cancelled) setProgrammes(res.data); // keep the list
            }) // end of the success handler
            .catch(() => { // runs when the request fails
                // the drop-down simply stays empty; the rest of the page still works
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, []); // an empty list means "run only once"

    // ----- Searching: whenever the search in the address changes, ask the server -----
    useEffect(() => { // runs when any part of the search changes
        let cancelled = false; // becomes true if a newer search replaces this one
        const started = performance.now(); // to measure how long the search takes
        api // use our shared connection
            .get("/api/beneficiaries", { // ask for beneficiaries
                params: { q: q || undefined, status: status || undefined, programmeId: programmeId || undefined, page, size: PAGE_SIZE }, // undefined values are left out
            }) // end of the request
            .then((res) => { // runs when the server answers
                if (!cancelled) setResult({ key, ...res.data, error: false, ms: performance.now() - started }); // keep the answer and the time
            }) // end of the success handler
            .catch(() => { // runs when the request fails
                if (!cancelled) setResult({ key, items: [], totalItems: 0, totalPages: 0, error: true, ms: 0 }); // remember the failure
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, [key, q, status, programmeId, page]); // run again when any part of the search changes

    // Sets or clears ONE filter in the address (name is "status" or "programme").
    const changeFilter = (name, value) => { // value = the new choice ("" clears it)
        setParams( // change the address
            (previous) => { // previous = the current address values
                const next = new URLSearchParams(previous); // a copy we can change
                if (value) next.set(name, value); // store the choice
                else next.delete(name); // or remove the filter
                next.delete("page"); // back to the first page
                return next; // the new address values
            }, // end of the update function
            { replace: true } // do not add a browser-history entry
        ); // end of setParams
    }; // end of changeFilter

    // Removes every word and filter, so the whole register is listed again.
    const clearFilters = () => { // runs when "Clear filters" is clicked
        setText(""); // empty the search box
        setParams(new URLSearchParams(), { replace: true }); // empty the address values
    }; // end of clearFilters

    // Moves to another page of results (page 0 is the first).
    const goToPage = (number) => { // number = the page to show
        setParams((previous) => { // change the address
            const next = new URLSearchParams(previous); // a copy we can change
            if (number > 0) next.set("page", String(number)); // store the page number
            else next.delete("page"); // the first page needs no number
            return next; // the new address values
        }); // end of setParams
    }; // end of goToPage

    return ( // draw the page
        <>
            {/* the navy bar */}
            <Topbar />
            {/* the main area */}
            <main className="page">
                {/* the page heading */}
                <div className="page-head">
                    <h2>Search Beneficiaries</h2>
                    <p>Search by name, beneficiary number or location. Every word you type must match.</p>
                </div>

                {/* the search box and the two filters */}
                <div className="toolbar">
                    <input
                        type="search"
                        placeholder="For example: Amina Kibera, or AFF-2026-000001"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        aria-label="Search beneficiaries"
                    />
                    <select value={status} onChange={(e) => changeFilter("status", e.target.value)} aria-label="Filter by status">
                        {STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={programmeId}
                        onChange={(e) => changeFilter("programme", e.target.value)}
                        aria-label="Filter by programme"
                    >
                        <option value="">All programmes</option>
                        {programmes.map((p) => (
                            <option key={p.programmeId} value={String(p.programmeId)}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                    {/* the clear button appears only when something is being filtered */}
                    {hasFilters && (
                        <button className="btn-outline" onClick={clearFilters}>
                            Clear filters
                        </button>
                    )}
                </div>

                {/* the result count and how long the search took (evidence for the 3-second requirement) */}
                {!loading && !result.error && (
                    <div className="result-count">
                        {result.totalItems} {result.totalItems === 1 ? "record" : "records"} found in {(result.ms / 1000).toFixed(2)} s
                    </div>
                )}

                {/* an error message if the server could not be reached */}
                {!loading && result.error && (
                    <div className="msg error" role="alert">
                        Could not load the results. Is the back end running?
                    </div>
                )}

                {/* while waiting show a message; afterwards show the table */}
                {loading ? (
                    <p>Searching...</p>
                ) : (
                    <div className="table-wrap">
                        <table className="table table-hover align-middle">
                            <thead>
                            <tr>
                                <th>Number</th>
                                <th>Name</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                            </thead>
                            <tbody>
                            {/* nothing matched */}
                            {result.items.length === 0 && !result.error && (
                                <tr>
                                    <td colSpan={5} className="text-center text-muted py-4">
                                        No beneficiaries match your search. Try fewer words or clear a filter.
                                    </td>
                                </tr>
                            )}
                            {/* one row per beneficiary */}
                            {result.items.map((b) => (
                                <tr key={b.beneficiaryId}>
                                    <td>{b.beneficiaryNumber}</td>
                                    <td>
                                        {b.firstName} {b.lastName}
                                    </td>
                                    <td>{b.location}</td>
                                    <td>
                                        <span className={`badge-status ${b.status.toLowerCase()}`}>{b.status}</span>
                                    </td>
                                    <td>
                                        <Link to={`/beneficiaries/${b.beneficiaryId}`} className="btn-brand">
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Previous / Next buttons, shown only when there is more than one page */}
                {!loading && result.totalPages > 1 && (
                    <div className="pager">
                        <button className="btn-outline" disabled={page === 0} onClick={() => goToPage(page - 1)}>
                            Previous
                        </button>
                        <span>
              Page {page + 1} of {result.totalPages}
            </span>
                        <button className="btn-outline" disabled={page + 1 >= result.totalPages} onClick={() => goToPage(page + 1)}>
                            Next
                        </button>
                    </div>
                )}
            </main>
        </>
    ); // end of the page
} // end of SearchBeneficiaries