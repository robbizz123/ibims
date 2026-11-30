// BeneficiaryPicker.jsx: a small search box for choosing ONE beneficiary.
// The person types a name or number; matching ACTIVE beneficiaries appear in a list; clicking
// one selects it. Used when enrolling a beneficiary in a programme.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when something changes
import api from "../api"; // our shared connection to the back end (it sends the login cookie)

export default function BeneficiaryPicker({ selected, onSelect, error }) { // selected = the chosen beneficiary or null
    const [text, setText] = useState(""); // what the person is typing right now
    const [term, setTerm] = useState(""); // the typed text after a short pause
    const [result, setResult] = useState({ term: "", items: [], failed: false }); // the latest answer from the server

    useEffect(() => { // runs whenever the typed text changes
        const timer = setTimeout(() => setTerm(text.trim()), 300); // wait 300 ms after the last keystroke
        return () => clearTimeout(timer); // typing again cancels the waiting timer
    }, [text]); // run again when "text" changes

    useEffect(() => { // runs whenever the paused text changes
        if (term.length < 2) return; // fewer than 2 letters: do not search yet
        let cancelled = false; // becomes true if a newer search replaces this one
        api // use our shared connection
            .get("/api/beneficiaries", { params: { q: term, status: "ACTIVE", size: 5 } }) // ask for up to 5 active matches
            .then((res) => { // runs when the server answers
                if (!cancelled) setResult({ term, items: res.data.items, failed: false }); // keep the matches
            }) // end of the success handler
            .catch(() => { // runs when the request fails
                if (!cancelled) setResult({ term, items: [], failed: true }); // remember that it failed
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, [term]); // run again when the paused text changes

    if (selected) { // a beneficiary has already been chosen
        return ( // show the choice instead of the search box
            <div className="field">
                {/* the label */}
                <label>
                    Beneficiary <span className="req">*</span>
                </label>
                {/* the chosen beneficiary with a button to change the choice */}
                <div className="chip">
          <span>
            {selected.beneficiaryNumber}: {selected.firstName} {selected.lastName}, {selected.location}
          </span>
                    <button
                        type="button"
                        className="link-button"
                        onClick={() => { // runs when "Change" is clicked
                            onSelect(null); // tell the page nothing is chosen any more
                            setText(""); // empty the search box
                            setTerm(""); // forget the paused text too
                        }}
                    >
                        Change
                    </button>
                </div>
            </div>
        ); // end of the chosen view
    } // end of the "already chosen" check

    const ready = term.length >= 2 && result.term === term; // the answer on screen matches what was typed
    const waiting = term.length >= 2 && result.term !== term; // we are still waiting for the answer

    return ( // the search view
        <div className="field">
            {/* the label with the red asterisk */}
            <label htmlFor="beneficiaryId">
                Beneficiary <span className="req">*</span>
            </label>
            {/* the search box; its id lets the form move the cursor here when there is an error */}
            <input
                id="beneficiaryId"
                type="search"
                placeholder="Type a name or beneficiary number"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={error ? "invalid" : ""}
                autoComplete="off"
            />
            {/* the error message from the form, if any */}
            {error && <div className="field-error" role="alert">{error}</div>}
            {/* a hint before the person has typed enough */}
            {!error && term.length < 2 && <div className="field-hint">Type at least 2 letters to search.</div>}
            {/* shown while the server is answering */}
            {waiting && <div className="field-hint">Searching...</div>}
            {/* shown when the request failed */}
            {ready && result.failed && <div className="field-error">Could not search. Is the back end running?</div>}
            {/* shown when nothing matched */}
            {ready && !result.failed && result.items.length === 0 && (
                <div className="field-hint">No active beneficiary matches that search.</div>
            )}
            {/* the list of matches; clicking one selects it */}
            {ready && result.items.length > 0 && (
                <ul className="picker-list">
                    {result.items.map((b) => (
                        <li key={b.beneficiaryId}>
                            <button type="button" onClick={() => onSelect(b)}>
                                {b.beneficiaryNumber}: {b.firstName} {b.lastName}, {b.location}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    ); // end of the search view
} // end of the BeneficiaryPicker component