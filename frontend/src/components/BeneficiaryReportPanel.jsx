// BeneficiaryReportPanel.jsx: the "Beneficiaries" tab of the Reports page.
// Filters (programme, status, location, registration dates), then the report: a total,
// bars by gender and age band, and a table preview. "Download Excel" exports exactly the
// report that is on the screen. Roles that may not see contact details get no phone or email.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when something changes
import api from "../api"; // our shared connection to the back end
import { downloadExcel } from "../download"; // saves an Excel file from the back end
import useForm from "../useForm"; // values and errors for the filter form
import useOnlineStatus from "../useOnlineStatus"; // is the device connected?
import { formatDate, todayLocal } from "../utils"; // date helpers
import CountBars from "./CountBars"; // the small bar chart
import FormField from "./FormField"; // one labelled box with its error

const PREVIEW_LIMIT = 200; // how many table rows to show on screen (the Excel file always has them all)

const EMPTY = { programmeId: "", status: "", location: "", from: "", to: "" }; // the filter form with no filters

const STATUS_OPTIONS = [ // the status drop-down choices
    { value: "ACTIVE", label: "Active" }, // active records
    { value: "DEACTIVATED", label: "Deactivated" }, // deactivated records
]; // end of STATUS_OPTIONS

// Checks the filters and returns { fieldName: "message" } for any problem.
function validate(values) { // values = what is currently in the filter form
    const errors = {}; // will hold the messages
    if (values.location.trim().length > 100) { // the location words are limited
        errors.location = "Location must be 100 characters or fewer"; // too long
    } // end of the location check
    if (values.from && values.to && values.to < values.from) { // both dates given, end before start?
        errors.to = "The end date cannot be before the start date"; // dates written yyyy-mm-dd compare correctly as text
    } // end of the date check
    return errors; // the list of problems (empty when all is well)
} // end of validate

// Turns the form values into the filters the back end expects. Empty ones become undefined, which axios leaves out.
function toParams(values) { // values = the filter form's values
    return { // the filters
        programmeId: values.programmeId || undefined, // the programme's id
        status: values.status || undefined, // ACTIVE or DEACTIVATED
        location: values.location.trim() || undefined, // the location words
        from: values.from || undefined, // registered from this day
        to: values.to || undefined, // registered up to this day
    }; // end of the filters
} // end of toParams

export default function BeneficiaryReportPanel({ programmes }) { // programmes = the list for the drop-down
    const online = useOnlineStatus(); // false while the device has no connection
    const [applied, setApplied] = useState({}); // the filters currently applied ({} = none, so the report opens with everything)
    const [result, setResult] = useState({ forFilters: null, data: null, error: "", ms: 0 }); // the latest answer; "forFilters" says which filters it belongs to
    const [banner, setBanner] = useState(null); // a message about the download
    const [downloading, setDownloading] = useState(false); // true while the Excel file is being prepared

    const { values, errors, handleChange, handleBlur, handleSubmit, reset } = useForm(EMPTY, validate); // the filter form

    const loading = result.forFilters !== applied; // the stored answer is for different filters: still waiting

    useEffect(() => { // runs when the panel opens and whenever new filters are applied
        let cancelled = false; // becomes true if newer filters replace these ones
        const started = performance.now(); // to measure how long the report takes
        api // use our shared connection
            .get("/api/reports/beneficiaries", { params: applied }) // ask the server for the report
            .then((res) => { // runs when the server answers
                if (!cancelled) setResult({ forFilters: applied, data: res.data, error: "", ms: performance.now() - started }); // keep the report and the time
            }) // end of the success handler
            .catch((err) => { // runs when the request fails
                if (!cancelled) { // only if these filters are still current
                    setResult({ // keep a message instead of data
                        forFilters: applied, // remember which filters this belongs to
                        data: null, // there is no report
                        error: err.response?.data?.message || "Could not generate the report. Is the back end running?", // the server's message, or a general one
                        ms: 0, // no time to show
                    }); // end of setResult
                } // end of the check
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, [applied]); // run again when new filters are applied

    const run = (vals) => { // runs only when the filters passed the browser checks
        setBanner(null); // clear any old message
        setApplied(toParams(vals)); // apply the new filters; this triggers the effect above
    }; // end of run

    const clear = () => { // runs when "Clear filters" is clicked
        reset(); // empty the filter form
        setBanner(null); // clear any old message
        setApplied({}); // go back to the unfiltered report
    }; // end of clear

    const download = async () => { // runs when "Download Excel" is clicked
        setBanner(null); // clear any old message
        setDownloading(true); // show "Preparing file..."
        try { // attempt the download
            await downloadExcel("/api/reports/beneficiaries/export", applied, `ibims-beneficiary-report-${todayLocal()}.xlsx`); // the same filters as the screen
            setBanner({ type: "ok", text: "The Excel file was downloaded." }); // confirm
        } catch (err) { // the download failed
            setBanner({ type: "error", text: err.message }); // show why
        } finally { // runs whether it worked or not
            setDownloading(false); // stop showing "Preparing file..."
        } // end of try/catch/finally
    }; // end of download

    const programmeOptions = programmes.map((p) => ({ value: String(p.programmeId), label: p.name })); // the programme drop-down choices
    const data = result.data; // the report, or null

    return ( // draw the panel
        <>
            {/* shown while the device has no connection */}
            {!online && (
                <div className="msg error" role="alert">
                    You are offline. Reports and downloads will work again when the connection returns.
                </div>
            )}

            {/* the filter form */}
            <div className="section-card">
                <h3>Filters</h3>
                <form onSubmit={handleSubmit(run)} noValidate>
                    <div className="filters">
                        <FormField
                            id="programmeId"
                            label="Programme"
                            options={programmeOptions}
                            placeholder="All programmes"
                            value={values.programmeId}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.programmeId}
                        />
                        <FormField
                            id="status"
                            label="Status"
                            options={STATUS_OPTIONS}
                            placeholder="All statuses"
                            value={values.status}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.status}
                        />
                        <FormField
                            id="location"
                            label="Location contains"
                            placeholder="For example: Kibera"
                            maxLength={100}
                            value={values.location}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.location}
                        />
                        <FormField
                            id="from"
                            label="Registered from"
                            type="date"
                            max={todayLocal()}
                            value={values.from}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.from}
                        />
                        <FormField
                            id="to"
                            label="Registered to"
                            type="date"
                            min={values.from || undefined}
                            max={todayLocal()}
                            value={values.to}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.to}
                        />
                    </div>
                    <div className="filters-actions">
                        <button type="submit" className="btn-brand" disabled={loading}>
                            Run report
                        </button>
                        <button type="button" className="btn-outline" onClick={clear}>
                            Clear filters
                        </button>
                    </div>
                </form>
            </div>

            {/* the download message */}
            {banner && (
                <div className={`msg ${banner.type}`} role="alert">
                    {banner.text}
                </div>
            )}

            {/* waiting, failed, or the report */}
            {loading && <p>Generating report...</p>}

            {!loading && result.error && (
                <div className="msg error" role="alert">
                    {result.error}
                </div>
            )}

            {!loading && data && (
                <>
                    {/* the download button and the timing line (evidence for the 10-second requirement) */}
                    <div className="report-actions">
                        <button className="btn-brand" onClick={download} disabled={downloading || !online}>
                            {downloading ? "Preparing file..." : "Download Excel"}
                        </button>
                        <span className="report-note" style={{ margin: 0 }}>
              Report generated in {(result.ms / 1000).toFixed(2)} s. The Excel file matches the filters shown here.
            </span>
                    </div>

                    {/* a note for roles that do not get contact details */}
                    {!data.includesContacts && (
                        <p className="report-note">Contact details are not included in reports for your role.</p>
                    )}

                    {/* the total */}
                    <div className="stats">
                        <div className="stat">
                            <div className="num">{data.total}</div>
                            <div className="lbl">Beneficiaries in this report</div>
                        </div>
                    </div>

                    {/* the two bar charts side by side */}
                    <div className="row-2">
                        <CountBars title="By gender" counts={data.byGender} total={data.total} />
                        <CountBars title="By age band (years)" counts={data.byAgeBand} total={data.total} />
                    </div>

                    {/* the table preview */}
                    <div className="section-card">
                        <h3>Beneficiaries</h3>
                        <div className="table-wrap">
                            <table className="table table-hover align-middle">
                                <thead>
                                <tr>
                                    <th>Number</th>
                                    <th>Name</th>
                                    <th>Gender</th>
                                    <th>Date of birth</th>
                                    <th>Age</th>
                                    <th>Location</th>
                                    <th>Status</th>
                                    <th>Registered</th>
                                    {/* contact columns exist only for roles that may see them */}
                                    {data.includesContacts && <th>Phone</th>}
                                    {data.includesContacts && <th>Email</th>}
                                </tr>
                                </thead>
                                <tbody>
                                {/* nothing matched the filters */}
                                {data.rows.length === 0 && (
                                    <tr>
                                        <td colSpan={data.includesContacts ? 10 : 8} className="text-center text-muted py-4">
                                            No beneficiaries match these filters.
                                        </td>
                                    </tr>
                                )}
                                {/* one row per beneficiary, up to the preview limit */}
                                {data.rows.slice(0, PREVIEW_LIMIT).map((r) => (
                                    <tr key={r.beneficiaryNumber}>
                                        <td>{r.beneficiaryNumber}</td>
                                        <td>{r.fullName}</td>
                                        <td>{r.gender}</td>
                                        <td>{formatDate(r.dateOfBirth)}</td>
                                        <td>{r.age}</td>
                                        <td>{r.location}</td>
                                        <td>
                                            <span className={`badge-status ${r.status.toLowerCase()}`}>{r.status}</span>
                                        </td>
                                        <td>{formatDate(r.registeredOn ? r.registeredOn.slice(0, 10) : "")}</td>
                                        {data.includesContacts && <td>{r.phone}</td>}
                                        {data.includesContacts && <td>{r.email || <span className="text-muted">None</span>}</td>}
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                        {/* a note when the table is cut short */}
                        {data.rows.length > PREVIEW_LIMIT && (
                            <p className="report-note" style={{ marginTop: 10 }}>
                                Showing the first {PREVIEW_LIMIT} of {data.rows.length} rows. Download the Excel file for the full list.
                            </p>
                        )}
                    </div>
                </>
            )}
        </>
    ); // end of the panel
} // end of BeneficiaryReportPanel