// ParticipationReportPanel.jsx: the "Participation" tab of the Reports page.
// One row per programme with active, completed and withdrawn counts and a completion rate.
// Filters: one programme, and an enrolment date range. "Download Excel" exports the same report.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when something changes
import api from "../api"; // our shared connection to the back end
import { downloadExcel } from "../download"; // saves an Excel file from the back end
import useForm from "../useForm"; // values and errors for the filter form
import useOnlineStatus from "../useOnlineStatus"; // is the device connected?
import { todayLocal } from "../utils"; // today's date as yyyy-mm-dd
import FormField from "./FormField"; // one labelled box with its error

const EMPTY = { programmeId: "", from: "", to: "" }; // the filter form with no filters

// Checks the filters and returns { fieldName: "message" } for any problem.
function validate(values) { // values = what is currently in the filter form
    const errors = {}; // will hold the messages
    if (values.from && values.to && values.to < values.from) { // both dates given, end before start?
        errors.to = "The end date cannot be before the start date"; // dates written yyyy-mm-dd compare correctly as text
    } // end of the date check
    return errors; // the list of problems (empty when all is well)
} // end of validate

// Turns the form values into the filters the back end expects. Empty ones become undefined, which axios leaves out.
function toParams(values) { // values = the filter form's values
    return { // the filters
        programmeId: values.programmeId || undefined, // the programme's id
        from: values.from || undefined, // enrolled from this day
        to: values.to || undefined, // enrolled up to this day
    }; // end of the filters
} // end of toParams

// Writes a completion rate, or "n/a" when nobody has finished yet.
function rateText(rate) { // rate = a percentage or null
    return rate === null || rate === undefined ? "n/a" : `${rate}%`; // for example 66.7%
} // end of rateText

export default function ParticipationReportPanel({ programmes }) { // programmes = the list for the drop-down
    const online = useOnlineStatus(); // false while the device has no connection
    const [applied, setApplied] = useState({}); // the filters currently applied ({} = none)
    const [result, setResult] = useState({ forFilters: null, data: null, error: "", ms: 0 }); // the latest answer
    const [banner, setBanner] = useState(null); // a message about the download
    const [downloading, setDownloading] = useState(false); // true while the Excel file is being prepared

    const { values, errors, handleChange, handleBlur, handleSubmit, reset } = useForm(EMPTY, validate); // the filter form

    const loading = result.forFilters !== applied; // the stored answer is for different filters: still waiting

    useEffect(() => { // runs when the panel opens and whenever new filters are applied
        let cancelled = false; // becomes true if newer filters replace these ones
        const started = performance.now(); // to measure how long the report takes
        api // use our shared connection
            .get("/api/reports/participation", { params: applied }) // ask the server for the report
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
            await downloadExcel("/api/reports/participation/export", applied, `ibims-participation-report-${todayLocal()}.xlsx`); // the same filters as the screen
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
                            id="from"
                            label="Enrolled from"
                            type="date"
                            max={todayLocal()}
                            value={values.from}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.from}
                        />
                        <FormField
                            id="to"
                            label="Enrolled to"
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
                    {/* the download button and the timing line */}
                    <div className="report-actions">
                        <button className="btn-brand" onClick={download} disabled={downloading || !online}>
                            {downloading ? "Preparing file..." : "Download Excel"}
                        </button>
                        <span className="report-note" style={{ margin: 0 }}>
              Report generated in {(result.ms / 1000).toFixed(2)} s. The Excel file matches the filters shown here.
            </span>
                    </div>

                    {/* the totals tiles */}
                    <div className="stats">
                        <div className="stat">
                            <div className="num">{data.totalActive}</div>
                            <div className="lbl">Active</div>
                        </div>
                        <div className="stat">
                            <div className="num">{data.totalCompleted}</div>
                            <div className="lbl">Completed</div>
                        </div>
                        <div className="stat">
                            <div className="num">{data.totalWithdrawn}</div>
                            <div className="lbl">Withdrawn</div>
                        </div>
                        <div className="stat">
                            <div className="num">{data.total}</div>
                            <div className="lbl">Total enrolments</div>
                        </div>
                        <div className="stat">
                            <div className="num">{rateText(data.overallCompletionRate)}</div>
                            <div className="lbl">Completion rate</div>
                        </div>
                    </div>

                    {/* the per-programme table */}
                    <div className="section-card">
                        <h3>By programme</h3>
                        <div className="table-wrap">
                            <table className="table table-hover align-middle">
                                <thead>
                                <tr>
                                    <th>Programme</th>
                                    <th>Status</th>
                                    <th>Active</th>
                                    <th>Completed</th>
                                    <th>Withdrawn</th>
                                    <th>Total</th>
                                    <th>Completion rate</th>
                                </tr>
                                </thead>
                                <tbody>
                                {/* no programmes match */}
                                {data.rows.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="text-center text-muted py-4">
                                            No programmes to report on yet.
                                        </td>
                                    </tr>
                                )}
                                {/* one row per programme */}
                                {data.rows.map((r) => (
                                    <tr key={r.programmeId}>
                                        <td>{r.programmeName}</td>
                                        <td>
                                            <span className={`badge-status ${r.programmeStatus.toLowerCase()}`}>{r.programmeStatus}</span>
                                        </td>
                                        <td>{r.active}</td>
                                        <td>{r.completed}</td>
                                        <td>{r.withdrawn}</td>
                                        <td>{r.total}</td>
                                        <td>{rateText(r.completionRate)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="report-note" style={{ marginTop: 10 }}>
                            Completion rate = completed divided by (completed + withdrawn). It is n/a until someone has finished.
                        </p>
                    </div>
                </>
            )}
        </>
    ); // end of the panel
} // end of ParticipationReportPanel