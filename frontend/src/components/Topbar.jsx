// Topbar.jsx
// The navy bar at the top of every signed-in page: logo, menu links,
// the person's name and role, and the Log-out button.

import { NavLink, useNavigate } from "react-router-dom";
// NavLink     = a link that knows whether it points at the page you are on
//               (React adds the class "active", which our CSS underlines in red)
// useNavigate = lets us move to another page from code
import { useAuth } from "../AuthContext"; // who is signed in + the logout function
import { clearAllDrafts } from "../drafts"; // removes saved form drafts from this device
import logo from "../assets/logo.png"; // the Affecto logo

export default function Topbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // Runs when the Log-out button is clicked.
    const handleLogout = async () => {
        clearAllDrafts(); // someone who logs out on purpose leaves no unsaved data behind
        await logout(); // end the session on the server
        navigate("/login"); // then go to the sign-in page
    };

    // The role is stored like PROGRAMME_OFFICER; replace the underscore so it reads nicely.
    const roleLabel = (user.role || "").replace("_", " ");

    // Only administrators and programme officers may register beneficiaries.
    const canRegister = user.role === "ADMINISTRATOR" || user.role === "PROGRAMME_OFFICER";

    return (
        <header className="topbar">
            {/* Left side: logo and menu links */}
            <div className="topbar-left">
        <span className="brand">
          <img src={logo} alt="Affecto IBIMS" />
        </span>
                <nav className="topnav">
                    {/* "end" means a link is only highlighted on exactly its own address */}
                    <NavLink to="/" end>
                        Home
                    </NavLink>
                    {/* Search is open to every role */}
                    <NavLink to="/beneficiaries" end>
                        Search
                    </NavLink>
                    {/* Programmes are visible to every role */}
                    <NavLink to="/programmes">Programmes</NavLink>
                    {/* Reports are open to the three staff roles; the server decides what each sees */}
                    <NavLink to="/reports">Reports</NavLink>
                    {canRegister && <NavLink to="/beneficiaries/new">Register Beneficiary</NavLink>}
                    {/* This link only exists for administrators; other roles never see it */}
                    {user.role === "ADMINISTRATOR" && <NavLink to="/admin/users">Manage Users</NavLink>}
                </nav>
            </div>

            {/* Right side: who is signed in and the Log-out button */}
            <div>
        <span className="who">
          {user.fullName} ({roleLabel})
        </span>
                <button className="btn-ghost" onClick={handleLogout}>
                    Log out
                </button>
            </div>
        </header>
    );
}