// Reports.jsx: the Reports page. Two tabs (Beneficiaries and Participation), each with filters,
// a report on screen, and an Excel download. Every staff role may open it; what each role
// sees inside the reports is decided by the server.

import { useEffect, useState } from "react"; // useState remembers values; useEffect runs code when the page opens
import api from "../api"; // our shared connection to the back end
import BeneficiaryReportPanel from "../components/BeneficiaryReportPanel"; // the Beneficiaries tab
import ParticipationReportPanel from "../components/ParticipationReportPanel"; // the Participation tab
import Topbar from "../components/Topbar"; // the navy bar at the top

const TABS = [ // the two tabs
    { value: "beneficiaries", label: "Beneficiaries" }, // the beneficiary report
    { value: "participation", label: "Participation" }, // the programme participation report
]; // end of TABS

export default function Reports() { // the page component
    const [tab, setTab] = useState("beneficiaries"); // which tab is showing
    const [programmes, setProgrammes] = useState([]); // the programmes for the filter drop-downs

    useEffect(() => { // runs once when the page opens
        let cancelled = false; // becomes true if the person leaves first
        api // use our shared connection
            .get("/api/programmes") // ask for every programme
            .then((res) => { // runs when the server answers
                if (!cancelled) setProgrammes(res.data); // keep the list
            }) // end of the success handler
            .catch(() => { // runs when the request fails
                // the drop-downs simply stay empty; the reports still work
            }); // end of the failure handler
        return () => { // the clean-up function
            cancelled = true; // ignore a late answer
        }; // end of the clean-up
    }, []); // an empty list means "run only once"

    return ( // draw the page
        <>
            {/* the navy bar */}
            <Topbar />
            {/* the main area */}
            <main className="page">
                {/* the page heading */}
                <div className="page-head">
                    <h2>Reports</h2>
                    <p>Summaries for decisions and planning. Download any report as an Excel file.</p>
                </div>

                {/* the tabs */}
                <div className="tabs">
                    {TABS.map((t) => (
                        <button
                            key={t.value}
                            className={`tab ${tab === t.value ? "active" : ""}`}
                            onClick={() => setTab(t.value)}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* only the chosen tab's panel is drawn */}
                {tab === "beneficiaries" ? (
                    <BeneficiaryReportPanel programmes={programmes} />
                ) : (
                    <ParticipationReportPanel programmes={programmes} />
                )}
            </main>
        </>
    ); // end of the page
} // end of Reports