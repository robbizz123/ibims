// ProtectedRoute.jsx
// A "gatekeeper" component. Wrap a page in it and the page only shows if:
//   1. the visitor is signed in, and
//   2. (optionally) their role is in the allowed list.

import { Navigate } from "react-router-dom"; // <Navigate> sends the visitor to another address
import { useAuth } from "./AuthContext"; // tells us who is signed in

// children = the page inside the gate; roles = an optional list such as ["ADMINISTRATOR"]
export default function ProtectedRoute({ children, roles }) {
    const { user, loading } = useAuth();

    // While we are still asking the server "who am I?", show a short waiting message.
    if (loading) {
        return <p className="text-center mt-5">Loading...</p>;
    }

    // Nobody is signed in: send them to the sign-in page.
    // "replace" stops the browser's back button from returning to the blocked page.
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // A list of allowed roles was given and this user's role is not in it: send them Home.
    if (roles && !roles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    // All checks passed, so show the page.
    return children;
}