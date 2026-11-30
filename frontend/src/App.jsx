// App.jsx
// The map of the application: which address shows which page, and who may see it.

import { Navigate, Route, Routes } from "react-router-dom"; // tools for address-based pages
import BeneficiaryRecord from "./pages/BeneficiaryRecord";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ManageUsers from "./pages/ManageUsers";
import ProgrammeDetail from "./pages/ProgrammeDetail";
import ProgrammeForm from "./pages/ProgrammeForm";
import ProgrammeList from "./pages/ProgrammeList";
import Reports from "./pages/Reports";
import RegisterBeneficiary from "./pages/RegisterBeneficiary";
import SearchBeneficiaries from "./pages/SearchBeneficiaries";
import Signup from "./pages/Signup";
import ProtectedRoute from "./ProtectedRoute"; // the gatekeeper

export default function App() {
    return (
        <Routes>
            {/* Public pages: anyone can open these */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Home: only for signed-in users, whatever their role */}
            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <Home />
                    </ProtectedRoute>
                }
            />

            {/* Search: every signed-in role. What each role SEES is decided by the server. */}
            <Route
                path="/beneficiaries"
                element={
                    <ProtectedRoute>
                        <SearchBeneficiaries />
                    </ProtectedRoute>
                }
            />

            {/* Register Beneficiary: administrators and programme officers only.
          This fixed address is matched before the "/beneficiaries/:id" one below. */}
            <Route
                path="/beneficiaries/new"
                element={
                    <ProtectedRoute roles={["ADMINISTRATOR", "PROGRAMME_OFFICER"]}>
                        <RegisterBeneficiary />
                    </ProtectedRoute>
                }
            />

            {/* One beneficiary's full record: every signed-in role; ":id" is the record's number */}
            <Route
                path="/beneficiaries/:id"
                element={
                    <ProtectedRoute>
                        <BeneficiaryRecord />
                    </ProtectedRoute>
                }
            />

            {/* Programmes: every signed-in role may VIEW the list and a programme's page */}
            <Route
                path="/programmes"
                element={
                    <ProtectedRoute>
                        <ProgrammeList />
                    </ProtectedRoute>
                }
            />

            {/* Create a programme: administrators and programme officers only */}
            <Route
                path="/programmes/new"
                element={
                    <ProtectedRoute roles={["ADMINISTRATOR", "PROGRAMME_OFFICER"]}>
                        <ProgrammeForm />
                    </ProtectedRoute>
                }
            />

            {/* Edit a programme: administrators and programme officers only */}
            <Route
                path="/programmes/:id/edit"
                element={
                    <ProtectedRoute roles={["ADMINISTRATOR", "PROGRAMME_OFFICER"]}>
                        <ProgrammeForm />
                    </ProtectedRoute>
                }
            />

            {/* One programme's page: every signed-in role (the buttons inside depend on the role) */}
            <Route
                path="/programmes/:id"
                element={
                    <ProtectedRoute>
                        <ProgrammeDetail />
                    </ProtectedRoute>
                }
            />
            {/* Reports: every signed-in staff role; the server decides which fields each role sees */}
            <Route
                path="/reports"
                element={
                    <ProtectedRoute>
                        <Reports />
                    </ProtectedRoute>
                }
            />
            {/* Manage Users: administrators only; anyone else is sent Home */}
            <Route
                path="/admin/users"
                element={
                    <ProtectedRoute roles={["ADMINISTRATOR"]}>
                        <ManageUsers />
                    </ProtectedRoute>
                }
            />

            {/* Any unknown address goes to Home (which sends visitors to sign in if needed) */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}