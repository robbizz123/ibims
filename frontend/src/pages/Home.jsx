// Home.jsx
// The first page a user sees after signing in: a greeting and a card for each task.

import { Link } from "react-router-dom"; // a link that does not reload the whole page
import { useAuth } from "../AuthContext"; // tells us who is signed in
import Topbar from "../components/Topbar"; // the shared navy bar
import { firstName } from "../utils"; // our helper that returns just the first name

export default function Home() {
    const { user } = useAuth();

    // Only administrators and programme officers may register beneficiaries.
    const canRegister = user.role === "ADMINISTRATOR" || user.role === "PROGRAMME_OFFICER";

    return (
        <>
            <Topbar />
            <main className="page">
                {/* Greets the person by FIRST NAME only, for example "Welcome, Robert" */}
                <h2>Welcome, {firstName(user.fullName)}</h2>
                <p style={{ color: "var(--mute)" }}>What would you like to do today?</p>

                <div className="cards">
                    {/* Real, working cards are links. Cards for modules we have not built yet are
              greyed out and marked "Coming soon". */}
                    {canRegister && (
                        <Link to="/beneficiaries/new" className="card-tile">
                            <h3>Register Beneficiary</h3>
                            <p>Add a new beneficiary to the register.</p>
                        </Link>
                    )}

                    {/* Search is available to every role */}
                    <Link to="/beneficiaries" className="card-tile">
                        <h3>Search Beneficiaries</h3>
                        <p>Find and view beneficiary records.</p>
                    </Link>

                    {/* Programmes are open to every role: management can view, officers can manage */}
                    <Link to="/programmes" className="card-tile">
                        <h3>Programmes</h3>
                        <p>Enrol beneficiaries and track progress.</p>
                    </Link>

                    {/* Reports are now live for every staff role */}
                    <Link to="/reports" className="card-tile">
                        <h3>Reports</h3>
                        <p>Summaries and Excel exports.</p>
                    </Link>

                    {/* Administrators also manage accounts */}
                    {user.role === "ADMINISTRATOR" && (
                        <Link to="/admin/users" className="card-tile">
                            <h3>Manage Users</h3>
                            <p>Approve accounts and assign roles.</p>
                        </Link>
                    )}
                </div>
            </main>
        </>
    );
}