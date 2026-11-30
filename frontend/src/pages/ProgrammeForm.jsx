// ProgrammeForm.jsx: the form for creating a programme (/programmes/new) and editing one
// (/programmes/:id/edit). A draft of the CREATE form is kept on this device, so a lost
// connection or a refresh never makes the person start again.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when the page opens
import { useNavigate, useParams } from "react-router-dom"; // useNavigate moves between pages; useParams reads the {id} from the address
import api from "../api"; // our shared connection to the back end
import { useAuth } from "../AuthContext"; // who is signed in (used to name the draft)
import FormField from "../components/FormField"; // one labelled box with its error
import Topbar from "../components/Topbar"; // the navy bar
import useForm from "../useForm"; // values, errors and the saved draft
import useOnlineStatus from "../useOnlineStatus"; // is the device connected?
import { validateChoice, validateRequired, validateTextLength } from "../validators"; // reusable checks

const STATUS_OPTIONS = ["Active", "Closed"]; // the choices in the status drop-down

const EMPTY = { name: "", description: "", startDate: "", endDate: "", status: "Active" }; // the empty form

// Checks every field and returns { fieldName: "message" } for the ones with a problem.
function validate(values) { // values = what is currently in the form
    const errors = {}; // will hold the messages
    const set = (key, message) => { // a small helper: store a message only when there is one
        if (message) errors[key] = message; // an empty message means "fine"
    }; // end of set
    set("name", validateTextLength(values.name, { label: "Programme name", min: 3, max: 100 })); // 3 to 100 characters
    if (values.description.trim().length > 1000) { // the description is optional but limited
        errors.description = "Description must be 1000 characters or fewer"; // too long
    } // end of the description check
    set("startDate", validateRequired(values.startDate, "Start date")); // every programme needs a start date
    if (values.startDate && values.endDate && values.endDate < values.startDate) { // both given, end before start?
        errors.endDate = "End date cannot be before the start date"; // dates written as yyyy-mm-dd compare correctly as text
    } // end of the end-date check
    set("status", validateChoice(values.status, STATUS_OPTIONS, "Status")); // Active or Closed
    return errors; // the list of problems (empty when all is well)
} // end of validate

// The form itself. "initial" is the starting content; "programmeId" is set only when editing.
function ProgrammeFormBody({ initial, programmeId }) { // two settings from the wrapper below
    const { user } = useAuth(); // who is signed in
    const navigate = useNavigate(); // lets us move to another page after saving
    const online = useOnlineStatus(); // false while the device has no connection
    const isEdit = programmeId !== undefined; // true when editing an existing programme

    const [banner, setBanner] = useState(null); // a message above the form
    const [submitting, setSubmitting] = useState(false); // true while waiting for the server

    const { values, errors, handleChange, handleBlur, handleSubmit, setFieldErrors, reset, draftRestoredAt } =
        useForm(initial, validate, { draftKey: isEdit ? undefined : `${user.userId}:newProgramme` }); // drafts only when creating

    const submit = async (vals) => { // runs only when every field passed the browser checks
        setBanner(null); // clear the old message
        setSubmitting(true); // show "Saving..."
        const payload = { // exactly what the server expects
            name: vals.name.trim(), // the tidy name
            description: vals.description.trim(), // the description (empty is fine)
            startDate: vals.startDate, // the start date
            endDate: vals.endDate || null, // the end date, or null when empty
            status: vals.status.toUpperCase(), // "Active" becomes "ACTIVE"
        }; // end of the payload
        try { // attempt the save
            const res = isEdit // choose update or create
                ? await api.put(`/api/programmes/${programmeId}`, payload) // update an existing programme
                : await api.post("/api/programmes", payload); // create a new one
            reset(); // clear the form and any saved draft
            navigate(`/programmes/${res.data.programmeId}`); // open the programme's page
        } catch (err) { // the save failed
            const status = err.response?.status; // the server's status code, if it answered
            const data = err.response?.data; // the server's message and field errors
            if (status === 400 && data?.errors) { // the server found field problems
                setFieldErrors(data.errors); // show each message under its own box
                setBanner({ type: "error", text: data.message }); // and the general message
            } else if (status === 409) { // the name is already used
                setFieldErrors({ name: data.message }); // show it under the name box
            } else if (err.response) { // any other answer from the server
                setBanner({ type: "error", text: data?.message || "Something went wrong. Your entries are still here. Please try again." }); // show it
            } else { // no answer at all: the connection or server is down
                setBanner({ type: "error", text: "Could not reach the server. Your entries are saved on this device. Press Save again when the connection returns." }); // reassure the person
            } // end of the error kinds
        } finally { // runs whether it worked or not
            setSubmitting(false); // stop showing "Saving..."
        } // end of try/catch/finally
    }; // end of submit

    return ( // draw the form page
        <>
            {/* the navy bar */}
            <Topbar />
            {/* the main area */}
            <main className="page">
                {/* the page heading */}
                <div className="page-head">
                    <h2>{isEdit ? "Edit programme" : "New programme"}</h2>
                    <p>
                        Fields marked <span className="req">*</span> are required.
                    </p>
                </div>

                {/* the form card */}
                <div className="form-card">
                    {/* shown while the device has no connection */}
                    {!online && (
                        <div className="msg error" role="alert">
                            You are offline. Your entries are saved on this device and will still be here when the connection returns.
                        </div>
                    )}

                    {/* shown when a saved draft was brought back */}
                    {draftRestoredAt && (
                        <div className="draft-note">
                            Your unsaved entries were restored.
                            <button type="button" className="link-button" onClick={reset}>
                                Start over
                            </button>
                        </div>
                    )}

                    {/* a message after trying to save */}
                    {banner && (
                        <div className={`msg ${banner.type}`} role="alert">
                            {banner.text}
                        </div>
                    )}

                    {/* noValidate turns off the browser's own pop-ups so ours show instead */}
                    <form onSubmit={handleSubmit(submit)} noValidate>
                        {/* the programme name */}
                        <FormField
                            id="name"
                            label="Programme name"
                            required
                            maxLength={100}
                            autoComplete="off"
                            value={values.name}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.name}
                        />
                        {/* the description: a taller box */}
                        <FormField
                            id="description"
                            label="Description (optional)"
                            multiline
                            rows={4}
                            maxLength={1000}
                            value={values.description}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.description}
                        />
                        {/* start and end dates side by side */}
                        <div className="row-2">
                            <FormField
                                id="startDate"
                                label="Start date"
                                type="date"
                                required
                                value={values.startDate}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.startDate}
                            />
                            <FormField
                                id="endDate"
                                label="End date (optional)"
                                type="date"
                                min={values.startDate || undefined}
                                value={values.endDate}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.endDate}
                            />
                        </div>
                        {/* the status drop-down */}
                        <FormField
                            id="status"
                            label="Status"
                            required
                            options={STATUS_OPTIONS}
                            value={values.status}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.status}
                            hint="A closed programme takes no new enrolments."
                        />

                        {/* Save is switched off while saving or while offline */}
                        <div className="form-actions">
                            <button type="submit" className="btn-brand" disabled={submitting || !online}>
                                {submitting ? "Saving..." : online ? "Save" : "Waiting for connection..."}
                            </button>
                            <button type="button" className="btn-outline" onClick={() => navigate(-1)}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </>
    ); // end of the form page
} // end of ProgrammeFormBody

// The page component. When editing it first loads the programme, then shows the form.
export default function ProgrammeForm() { // used for both /programmes/new and /programmes/:id/edit
    const { id } = useParams(); // the programme number from the address (missing when creating)
    const [state, setState] = useState({ id: null, initial: null, error: "" }); // the loaded programme, when editing

    useEffect(() => { // runs when the page opens or the id changes
        if (!id) return; // creating: there is nothing to load
        let cancelled = false; // becomes true if the person leaves first
        api // use our shared connection
            .get(`/api/programmes/${id}`) // ask for this programme
            .then((res) => { // runs when the server answers
                const p = res.data.programme; // the programme part of the answer
                if (!cancelled) { // only if the page is still open
                    setState({ // turn the programme into starting form values
                        id, // remember which programme this is
                        initial: { // the form's starting content
                            name: p.name, // the name
                            description: p.description || "", // the description (empty text when none)
                            startDate: p.startDate || "", // the start date
                            endDate: p.endDate || "", // the end date (empty text when none)
                            status: p.status === "CLOSED" ? "Closed" : "Active", // the status, written the way the drop-down shows it
                        }, // end of the starting content
                        error: "", // no error
                    }); // end of setState
                } // end of the "still open" check
            }) // end of the success handler
            .catch((err) => { // runs when the request fails
                if (!cancelled) { // only if the page is still open
                    setState({ id, initial: null, error: err.response?.status === 404 ? "This programme was not found." : "Could not load this programme. Is the back end running?" }); // store a message
                } // end of the check
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, [id]); // run again when the id changes

    if (!id) { // creating a new programme
        return <ProgrammeFormBody initial={EMPTY} />; // show the empty form
    } // end of the create case

    if (state.id !== id) { // the programme has not arrived yet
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
                </main>
            </>
        ); // end of the error page
    } // end of the error case

    return <ProgrammeFormBody key={id} initial={state.initial} programmeId={id} />; // show the form filled with the programme
} // end of ProgrammeForm