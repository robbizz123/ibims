// ManageUsers.jsx
// The administrator's screen for managing accounts:
// list users, approve or reject new accounts, change roles, deactivate and reactivate.
// Every button here calls an endpoint we built earlier on the back end (UserAdminController).

import { useEffect, useState } from "react";
// useState  = remembers values on the screen (the user list, the selected tab, ...)
// useEffect = runs code when the page first appears (we use it to load the users)

import api from "../api"; // our shared connection to the back end (it sends the login cookie)
import { useAuth } from "../AuthContext"; // tells us who is signed in
import Topbar from "../components/Topbar"; // the navy bar at the top

// The roles an administrator can give.
// "value" is what the server expects; "label" is what people read on screen.
const ROLES = [
    { value: "ADMINISTRATOR", label: "Administrator" },
    { value: "PROGRAMME_OFFICER", label: "Programme Officer" },
    { value: "MANAGEMENT", label: "Management" },
];

// The tabs above the table. "ALL" is not a real status; it means "show everyone".
const FILTERS = [
    { value: "ALL", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "ACTIVE", label: "Active" },
    { value: "DEACTIVATED", label: "Deactivated" },
];

// Turns a stored role such as PROGRAMME_OFFICER into "Programme Officer".
function roleLabel(role) {
    const found = ROLES.find((r) => r.value === role);
    return found ? found.label : "-"; // pending users have no role yet, so show a dash
}

// Turns a date from the server into something readable, for example "7 Nov 2026, 10:30".
function formatDate(value) {
    if (!value) return "Never"; // a user who has never signed in has no last-login date
    return new Date(value).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });
}

export default function ManageUsers() {
    // "me" is the administrator who is signed in (used to protect their own row)
    const { user: me } = useAuth();

    // Each useState gives us [the value, a function to change it].
    const [users, setUsers] = useState([]); // the list of users from the server
    const [loading, setLoading] = useState(true); // true until the first load finishes
    const [filter, setFilter] = useState("ALL"); // which tab is selected
    const [banner, setBanner] = useState(null); // the green or amber message at the top
    const [chosen, setChosen] = useState({}); // role picked for each PENDING user: { userId: role }
    const [rowErrors, setRowErrors] = useState({}); // validation message for each row: { userId: text }

    // A counter that works like a "reload" button. Whenever its number changes, the effect
    // below runs again and fetches a fresh list. Actions add 1 to it after they succeed.
    const [reloadKey, setReloadKey] = useState(0);

    // Loads the users from the server: once when the page first appears, and again
    // every time reloadKey changes.
    useEffect(() => {
        // If the person leaves the page before the server answers, we must not update the screen.
        let cancelled = false;

        api
            .get("/api/admin/users") // GET the list of users
            .then((res) => {
                if (!cancelled) setUsers(res.data); // keep the list in memory so the screen redraws
            })
            .catch(() => {
                // "catch" with no name is fine because we do not need the error details here.
                if (!cancelled) {
                    setBanner({ type: "error", text: "Could not load users. Is the back end running?" });
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false); // whether it worked or not, stop showing "Loading"
            });

        // This clean-up function runs when the page closes or before the effect runs again.
        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    // How many users match a tab, for the number in brackets on the tab.
    const countFor = (value) =>
        value === "ALL" ? users.length : users.filter((u) => u.status === value).length;

    // The users to show in the table, depending on the selected tab.
    const visible = filter === "ALL" ? users : users.filter((u) => u.status === filter);

    // Runs one action (approve, reject, ...). It shows a green message on success,
    // or the server's own message on failure, then asks for a fresh list so the table is up to date.
    const perform = async (call, successText) => {
        setBanner(null); // clear the old message
        try {
            await call(); // do the request
            setBanner({ type: "ok", text: successText });
            setReloadKey((k) => k + 1); // ask the effect above to fetch a fresh list
        } catch (err) {
            setBanner({
                type: "error",
                text: err.response?.data?.message || "Could not complete the action. Please try again.",
            });
        }
    };

    // Remembers the role picked for a pending user and clears any error on that row.
    const chooseRole = (userId, role) => {
        setChosen((prev) => ({ ...prev, [userId]: role }));
        setRowErrors((prev) => ({ ...prev, [userId]: "" }));
    };

    // APPROVE: needs a role. If none was chosen, show a message under that row instead of sending.
    const approve = (u) => {
        const role = chosen[u.userId];
        if (!role) {
            setRowErrors((prev) => ({ ...prev, [u.userId]: "Choose a role before approving" }));
            return; // stop here, nothing is sent to the server
        }
        perform(
            () => api.post(`/api/admin/users/${u.userId}/approve`, { role }),
            `${u.fullName} approved as ${roleLabel(role)}`
        );
    };

    // REJECT: removes a pending request. window.confirm shows a Yes/No box first.
    const reject = (u) => {
        if (!window.confirm(`Reject and remove the account request from ${u.fullName}?`)) return;
        perform(
            () => api.post(`/api/admin/users/${u.userId}/reject`),
            `Request from ${u.fullName} rejected`
        );
    };

    // CHANGE ROLE: for an active user. Ask first, and do nothing if the choice is unchanged.
    const changeRole = (u, role) => {
        if (!role || role === u.role) return;
        if (!window.confirm(`Change ${u.fullName}’s role to ${roleLabel(role)}?`)) return;
        perform(
            () => api.put(`/api/admin/users/${u.userId}/role`, { role }),
            `${u.fullName} is now ${roleLabel(role)}`
        );
    };

    // DEACTIVATE: stops the user from signing in. Ask first.
    const deactivate = (u) => {
        if (!window.confirm(`Deactivate ${u.fullName}? They will no longer be able to sign in.`)) return;
        perform(
            () => api.post(`/api/admin/users/${u.userId}/deactivate`),
            `${u.fullName} deactivated`
        );
    };

    // REACTIVATE: lets a deactivated user sign in again.
    const reactivate = (u) => {
        perform(
            () => api.post(`/api/admin/users/${u.userId}/reactivate`),
            `${u.fullName} reactivated`
        );
    };

    // Decides which controls appear in the "Actions" column of a row.
    const renderActions = (u) => {
        // Your own row: no buttons, so you cannot lock yourself out.
        if (u.email === me.email) {
            return <span className="text-muted">This is your account</span>;
        }

        // PENDING: choose a role, then Approve or Reject.
        if (u.status === "PENDING") {
            return (
                <div>
                    <div className="row-actions">
                        <select
                            value={chosen[u.userId] || ""}
                            onChange={(e) => chooseRole(u.userId, e.target.value)}
                            aria-label={`Role for ${u.fullName}`}
                        >
                            <option value="">Choose role…</option>
                            {ROLES.map((r) => (
                                <option key={r.value} value={r.value}>
                                    {r.label}
                                </option>
                            ))}
                        </select>
                        <button className="btn-brand" onClick={() => approve(u)}>
                            Approve
                        </button>
                        <button className="btn-danger-outline" onClick={() => reject(u)}>
                            Reject
                        </button>
                    </div>
                    {/* The validation message, shown only if there is one for this row */}
                    {rowErrors[u.userId] && <div className="field-error">{rowErrors[u.userId]}</div>}
                </div>
            );
        }

        // ACTIVE: change the role from the drop-down, or deactivate.
        if (u.status === "ACTIVE") {
            return (
                <div className="row-actions">
                    <select
                        value={u.role || ""}
                        onChange={(e) => changeRole(u, e.target.value)}
                        aria-label={`Change role for ${u.fullName}`}
                    >
                        {ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                                {r.label}
                            </option>
                        ))}
                    </select>
                    <button className="btn-danger-outline" onClick={() => deactivate(u)}>
                        Deactivate
                    </button>
                </div>
            );
        }

        // DEACTIVATED: the only thing to do is reactivate.
        return (
            <button className="btn-brand" onClick={() => reactivate(u)}>
                Reactivate
            </button>
        );
    };

    return (
        <>
            <Topbar />
            <main className="page">
                {/* Page heading */}
                <div className="page-head">
                    <h2>Manage Users</h2>
                    <p>Approve new accounts, assign roles, and deactivate users.</p>
                </div>

                {/* Green (ok) or amber (error) message after an action */}
                {banner && (
                    <div className={`msg ${banner.type}`} role="alert">
                        {banner.text}
                    </div>
                )}

                {/* Filter tabs with counts; the selected one gets the "active" class (navy) */}
                <div className="tabs">
                    {FILTERS.map((f) => (
                        <button
                            key={f.value}
                            className={`tab ${filter === f.value ? "active" : ""}`}
                            onClick={() => setFilter(f.value)}
                        >
                            {f.label} ({countFor(f.value)})
                        </button>
                    ))}
                </div>

                {/* While the first load is running show a message; afterwards show the table */}
                {loading ? (
                    <p>Loading users...</p>
                ) : (
                    <div className="table-wrap">
                        <table className="table table-hover align-middle">
                            <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Registered</th>
                                <th>Last login</th>
                                <th>Actions</th>
                            </tr>
                            </thead>
                            <tbody>
                            {/* If the selected tab has no users, say so */}
                            {visible.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="text-center text-muted py-4">
                                        No users in this view.
                                    </td>
                                </tr>
                            )}

                            {/* One table row per user. "key" helps React track each row. */}
                            {visible.map((u) => (
                                <tr key={u.userId}>
                                    <td>
                                        {u.fullName}
                                        {u.email === me.email && <span className="text-muted"> (you)</span>}
                                    </td>
                                    <td>{u.email}</td>
                                    <td>{roleLabel(u.role)}</td>
                                    <td>
                                        {/* The status text in lower case becomes a CSS class that sets the colour */}
                                        <span className={`badge-status ${u.status.toLowerCase()}`}>{u.status}</span>
                                    </td>
                                    <td>{formatDate(u.createdAt)}</td>
                                    <td>{formatDate(u.lastLoginAt)}</td>
                                    <td>{renderActions(u)}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>
        </>
    );
}