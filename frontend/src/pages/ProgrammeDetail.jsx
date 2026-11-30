// ProgrammeDetail.jsx: one programme's page. Shows its details and totals, lets administrators
// and programme officers enrol beneficiaries, and lists every participant with their status.
// Active participants can be marked Completed or Withdrawn. Management sees it read-only.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when the page opens
import { Link, useParams } from "react-router-dom"; // Link = a link; useParams reads the {id} from the address
import api from "../api"; // our shared connection to the back end
import { useAuth } from "../AuthContext"; // who is signed in
import BeneficiaryPicker from "../components/BeneficiaryPicker"; // the search-and-choose box
import FormField from "../components/FormField"; // one labelled box with its error
import Topbar from "../components/Topbar"; // the navy bar
import useForm from "../useForm"; // values and errors for the enrol form
import { formatDate, todayLocal } from "../utils"; // date helpers
import { validateRequired } from "../validators"; // reusable checks

// Checks the enrol form and returns { fieldName: "message" } for the problems.
function validateEnrol(values) { // values = what is currently in the form
    const errors = {}; // will hold the messages
    if (!values.beneficiaryId) errors.beneficiaryId = "Choose a beneficiary"; // someone must be chosen
    const dateError = validateRequired(values.enrolmentDate, "Enrolment date"); // the date must be filled in
    if (dateError) errors.enrolmentDate = dateError; // missing date
    else if (values.enrolmentDate > todayLocal()) errors.enrolmentDate = "Enrolment date cannot be in the future"; // yyyy-mm-dd text compares correctly
    return errors; // the list of problems (empty when all is well)
} // end of validateEnrol

export default function ProgrammeDetail() { // the page component
    const { id } = useParams(); // the programme number from the address
    const { user } = useAuth(); // who is signed in
    const canManage = user.role === "ADMINISTRATOR" || user.role === "PROGRAMME_OFFICER"; // may this role change things?

    const [state, setState] = useState({ id: null, data: null, error: "" }); // the loaded programme and participants
    const [reloadKey, setReloadKey] = useState(0); // adding 1 makes the page fetch fresh data
    const [banner, setBanner] = useState(null); // a green or amber message at the top
    const [selected, setSelected] = useState(null); // the beneficiary chosen in the picker
    const [enrolling, setEnrolling] = useState(false); // true while the enrol request is running
    const [pending, setPending] = useState(null); // the row currently being completed or withdrawn, or null

    const { values, errors, handleChange, handleBlur, handleSubmit, setFieldErrors, reset } = useForm(
        { beneficiaryId: "", enrolmentDate: todayLocal() }, // the form starts with no beneficiary and today's date
        validateEnrol // the checks to run
    ); // end of useForm

    useEffect(() => { // runs when the page opens, when the id changes, and after every change we make
        let cancelled = false; // becomes true if the person leaves first
        api // use our shared connection
            .get(`/api/programmes/${id}`) // ask for the programme with its participants
            .then((res) => { // runs when the server answers
                if (!cancelled) setState({ id, data: res.data, error: "" }); // keep the answer
            }) // end of the success handler
            .catch((err) => { // runs when the request fails
                if (!cancelled) { // only if the page is still open
                    setState({ id, data: null, error: err.response?.status === 404 ? "This programme was not found." : "Could not load this programme. Is the back end running?" }); // keep a message
                } // end of the check
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, [id, reloadKey]); // run again when the id or the reload counter changes

    const loading = state.id !== id; // the stored answer is for a different programme: still waiting

    // Called by the picker when a beneficiary is chosen (or cleared with null).
    const pick = (beneficiary) => { // beneficiary = the chosen one, or null
        setSelected(beneficiary); // remember the person to show in the chip
        handleChange({ target: { name: "beneficiaryId", value: beneficiary ? String(beneficiary.beneficiaryId) : "" } }); // tell the form
    }; // end of pick

    // Runs only when the enrol form passed the browser checks.
    const submitEnrol = async (vals) => { // vals = the form values
        setBanner(null); // clear the old message
        setEnrolling(true); // show "Enrolling..."
        try { // attempt the enrolment
            const res = await api.post(`/api/programmes/${id}/enrolments`, { // send it to the server
                beneficiaryId: Number(vals.beneficiaryId), // the id must be a number
                enrolmentDate: vals.enrolmentDate, // the date
            }); // end of the request
            setBanner({ type: "ok", text: `${res.data.firstName} ${res.data.lastName} enrolled` }); // confirm
            setSelected(null); // clear the chosen beneficiary
            reset(); // clear the form
            setReloadKey((k) => k + 1); // fetch fresh data so the table updates
        } catch (err) { // the enrolment failed
            const data = err.response?.data; // the server's message and field errors
            if (err.response?.status === 400 && data?.errors) { // field problems
                setFieldErrors(data.errors); // show each under its own box
            } else if (err.response) { // any other answer (for example "already enrolled")
                setBanner({ type: "error", text: data?.message || "Could not enrol. Please try again." }); // show the server's message
            } else { // no answer at all
                setBanner({ type: "error", text: "Could not reach the server. Please try again when the connection returns." }); // explain
            } // end of the error kinds
        } finally { // runs whether it worked or not
            setEnrolling(false); // stop showing "Enrolling..."
        } // end of try/catch/finally
    }; // end of submitEnrol

    // Opens the small "completed on / withdrawn on" form inside a participant's row.
    const startChange = (participant, status) => { // status = COMPLETED or WITHDRAWN
        setPending({ enrolmentId: participant.enrolmentId, status, date: todayLocal(), enrolmentDate: participant.enrolmentDate, error: "" }); // remember which row and the default date
    }; // end of startChange

    // Saves the completion or withdrawal.
    const saveChange = async () => { // runs when Save is clicked in the row
        if (!pending.date) { // the date box is empty
            setPending({ ...pending, error: "Date is required" }); // show a message
            return; // stop here
        } // end of the empty check
        if (pending.date > todayLocal()) { // the date is in the future
            setPending({ ...pending, error: "Date cannot be in the future" }); // show a message
            return; // stop here
        } // end of the future check
        if (pending.date < pending.enrolmentDate) { // the date is before the person joined
            setPending({ ...pending, error: `The date cannot be before the enrolment date (${formatDate(pending.enrolmentDate)})` }); // show a message
            return; // stop here
        } // end of the order check
        try { // attempt the save
            await api.put(`/api/enrolments/${pending.enrolmentId}/status`, { status: pending.status, statusDate: pending.date }); // send it
            setBanner({ type: "ok", text: `Recorded as ${pending.status.toLowerCase()}` }); // confirm
            setPending(null); // close the small form
            setReloadKey((k) => k + 1); // fetch fresh data so the table and totals update
        } catch (err) { // the save failed
            setPending({ ...pending, error: err.response?.data?.message || "Could not save. Please try again." }); // show the message in the row
        } // end of try/catch
    }; // end of saveChange

    if (loading) { // still waiting for the programme
        return ( // draw a waiting page
            <>
                <Topbar />
                <main className="page">
                    <p>Loading programme...</p>
                </main>
            </>
        ); // end of the waiting page
    } // end of the loading case

    if (state.error) { // loading failed
        return ( // draw an error page
            <>
                <Topbar />
                <main className="page">
                    <div className="msg error" role="alert">
                        {state.error}
                    </div>
                    <Link to="/programmes" className="btn-outline">
                        Back to programmes
                    </Link>
                </main>
            </>
        ); // end of the error page
    } // end of the error case

    const { programme, participants } = state.data; // take the two parts out of the answer
    const total = programme.activeCount + programme.completedCount + programme.withdrawnCount; // everyone ever enrolled

    return ( // draw the page
        <>
            {/* the navy bar */}
            <Topbar />
            {/* the main area */}
            <main className="page">
                {/* the heading with the programme name, status and Edit button */}
                <div className="page-head d-flex justify-content-between align-items-end flex-wrap gap-2">
                    <div>
                        <h2>
                            {programme.name}{" "}
                            <span className={`badge-status ${programme.status.toLowerCase()}`}>{programme.status}</span>
                        </h2>
                        <p>
                            {formatDate(programme.startDate)}
                            {programme.endDate ? ` to ${formatDate(programme.endDate)}` : " (no end date)"}
                        </p>
                    </div>
                    {canManage && (
                        <Link to={`/programmes/${programme.programmeId}/edit`} className="btn-outline">
                            Edit programme
                        </Link>
                    )}
                </div>

                {/* the description, when there is one */}
                {programme.description && <p>{programme.description}</p>}

                {/* a green or amber message after an action */}
                {banner && (
                    <div className={`msg ${banner.type}`} role="alert">
                        {banner.text}
                    </div>
                )}

                {/* the totals tiles */}
                <div className="stats">
                    <div className="stat">
                        <div className="num">{programme.activeCount}</div>
                        <div className="lbl">Active</div>
                    </div>
                    <div className="stat">
                        <div className="num">{programme.completedCount}</div>
                        <div className="lbl">Completed</div>
                    </div>
                    <div className="stat">
                        <div className="num">{programme.withdrawnCount}</div>
                        <div className="lbl">Withdrawn</div>
                    </div>
                    <div className="stat">
                        <div className="num">{total}</div>
                        <div className="lbl">Total enrolled</div>
                    </div>
                </div>

                {/* the enrol form: only for roles that may change things, and only while the programme is active */}
                {canManage && programme.status === "ACTIVE" && (
                    <div className="section-card">
                        <h3>Enrol a beneficiary</h3>
                        <form onSubmit={handleSubmit(submitEnrol)} noValidate>
                            <div className="row-2">
                                {/* the search-and-choose box */}
                                <BeneficiaryPicker selected={selected} onSelect={pick} error={errors.beneficiaryId} />
                                {/* the enrolment date, today by default and never in the future */}
                                <FormField
                                    id="enrolmentDate"
                                    label="Enrolment date"
                                    type="date"
                                    required
                                    max={todayLocal()}
                                    value={values.enrolmentDate}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    error={errors.enrolmentDate}
                                />
                            </div>
                            <button type="submit" className="btn-brand" disabled={enrolling}>
                                {enrolling ? "Enrolling..." : "Enrol"}
                            </button>
                        </form>
                    </div>
                )}

                {/* a note instead of the form when the programme is closed */}
                {canManage && programme.status === "CLOSED" && (
                    <div className="msg error">This programme is closed. Edit it and set it to Active to enrol more beneficiaries.</div>
                )}

                {/* the participants table */}
                <div className="section-card">
                    <h3>Participants</h3>
                    <div className="table-wrap">
                        <table className="table table-hover align-middle">
                            <thead>
                            <tr>
                                <th>Number</th>
                                <th>Name</th>
                                <th>Location</th>
                                <th>Enrolled</th>
                                <th>Status</th>
                                <th>Since</th>
                                {canManage && <th>Actions</th>}
                            </tr>
                            </thead>
                            <tbody>
                            {/* nobody is enrolled yet */}
                            {participants.length === 0 && (
                                <tr>
                                    <td colSpan={canManage ? 7 : 6} className="text-center text-muted py-4">
                                        No beneficiaries are enrolled yet.
                                    </td>
                                </tr>
                            )}
                            {/* one row per enrolment */}
                            {participants.map((p) => (
                                <tr key={p.enrolmentId}>
                                    <td>
                                        <Link to={`/beneficiaries/${p.beneficiaryId}`}>{p.beneficiaryNumber}</Link>
                                    </td>
                                    <td>
                                        {p.firstName} {p.lastName}
                                    </td>
                                    <td>{p.location}</td>
                                    <td>{formatDate(p.enrolmentDate)}</td>
                                    <td>
                                        <span className={`badge-status ${p.status.toLowerCase()}`}>{p.status}</span>
                                    </td>
                                    <td>{formatDate(p.statusDate)}</td>
                                    {canManage && (
                                        <td>
                                            {/* only active enrolments can be changed */}
                                            {p.status === "ACTIVE" &&
                                                (pending && pending.enrolmentId === p.enrolmentId ? (
                                                    // the small date form for this row
                                                    <div>
                                                        <div className="inline-status">
                                                            <span>{pending.status === "COMPLETED" ? "Completed on" : "Withdrawn on"}</span>
                                                            <input
                                                                type="date"
                                                                value={pending.date}
                                                                min={p.enrolmentDate}
                                                                max={todayLocal()}
                                                                onChange={(e) => setPending({ ...pending, date: e.target.value, error: "" })}
                                                                aria-label="Date"
                                                            />
                                                            <button className="btn-brand" onClick={saveChange}>
                                                                Save
                                                            </button>
                                                            <button className="btn-outline" onClick={() => setPending(null)}>
                                                                Cancel
                                                            </button>
                                                        </div>
                                                        {pending.error && <div className="field-error">{pending.error}</div>}
                                                    </div>
                                                ) : (
                                                    // the two buttons that open the small form
                                                    <div className="row-actions">
                                                        <button className="btn-brand" onClick={() => startChange(p, "COMPLETED")}>
                                                            Completed
                                                        </button>
                                                        <button className="btn-danger-outline" onClick={() => startChange(p, "WITHDRAWN")}>
                                                            Withdrawn
                                                        </button>
                                                    </div>
                                                ))}
                                        </td>
                                    )}
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* a Back button */}
                <Link to="/programmes" className="btn-outline">
                    Back to programmes
                </Link>
            </main>
        </>
    ); // end of the page
} // end of ProgrammeDetail