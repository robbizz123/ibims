// RegisterBeneficiary.jsx
// The beneficiary registration form (Figure 17 in the proposal).
//
// What it does:
//   - checks every field in the browser and shows a specific message under each box;
//   - sends the data to POST /api/beneficiaries;
//   - if the beneficiary is a DUPLICATE, shows the existing record and does NOT save;
//   - on success, shows the new beneficiary number;
//   - saves a draft on this device as the person types, so a refresh, a lost connection
//     or an expired session never loses their work.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api"; // our shared connection to the back end
import { useAuth } from "../AuthContext"; // who is signed in
import FormField from "../components/FormField"; // one labelled box with its error
import Topbar from "../components/Topbar"; // the navy bar
import useForm from "../useForm"; // values, errors and the saved draft
import useOnlineStatus from "../useOnlineStatus"; // is the device connected?
import {
    validateChoice,
    validateDateOfBirth,
    validateOptionalEmail,
    validatePersonName,
    validatePhone,
    validateTextLength,
} from "../validators";

const GENDERS = ["Female", "Male", "Other"]; // the only accepted choices (same as the server)

// The form when it is empty. The keys must match the "id" of each FormField below.
const EMPTY_FORM = {
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    phone: "",
    email: "",
    location: "",
};

// Today's date as yyyy-mm-dd in the person's own time zone. The date box uses it as its
// latest allowed date, so a future date of birth cannot even be picked.
function todayLocal() {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${month}-${day}`;
}

// Turns a saved time into something readable, for example "10:42".
function formatTime(ms) {
    return new Date(ms).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
}

// Checks all the fields and returns an object like { phone: "message", ... }.
// Only fields with a problem appear in it.
function validate(values) {
    const errors = {};
    const set = (key, message) => {
        if (message) errors[key] = message;
    };
    set("firstName", validatePersonName(values.firstName, "First name"));
    set("lastName", validatePersonName(values.lastName, "Last name"));
    set("dateOfBirth", validateDateOfBirth(values.dateOfBirth));
    set("gender", validateChoice(values.gender, GENDERS, "Gender"));
    set("phone", validatePhone(values.phone));
    set("email", validateOptionalEmail(values.email)); // email is optional
    set("location", validateTextLength(values.location, { label: "Location", min: 2, max: 100 }));
    return errors;
}

export default function RegisterBeneficiary() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const online = useOnlineStatus(); // false while the device has no connection

    const [banner, setBanner] = useState(null); // a message above the form
    const [duplicates, setDuplicates] = useState([]); // existing records that match
    const [saved, setSaved] = useState(null); // the new record after a successful save
    const [submitting, setSubmitting] = useState(false); // true while waiting for the server

    // The form helper. draftKey includes the user's id so one person's draft is never shown
    // to another person using the same computer.
    const {
        values,
        errors,
        handleChange,
        handleBlur,
        handleSubmit,
        setFieldErrors,
        reset,
        draftRestoredAt,
    } = useForm(EMPTY_FORM, validate, { draftKey: `${user.userId}:registerBeneficiary` });

    // Runs only when every field passed the browser checks.
    const submit = async (vals) => {
        setBanner(null);
        setDuplicates([]);
        setSubmitting(true);

        // Build exactly what the server expects: spaces removed from the phone, text trimmed.
        const payload = {
            firstName: vals.firstName.trim(),
            lastName: vals.lastName.trim(),
            dateOfBirth: vals.dateOfBirth,
            gender: vals.gender,
            phone: vals.phone.replace(/\s+/g, ""),
            email: vals.email.trim(),
            location: vals.location.trim(),
        };

        try {
            const res = await api.post("/api/beneficiaries", payload);
            setSaved(res.data); // show the success panel with the new number
            reset(); // empty the form AND delete the saved draft
        } catch (err) {
            const status = err.response?.status;
            const data = err.response?.data;

            if (status === 409 && data?.duplicates) {
                // Already registered: show the existing record. Nothing was saved.
                setDuplicates(data.duplicates);
                setBanner({ type: "error", text: data.message });
            } else if (status === 400 && data?.errors) {
                // The server found problems in specific fields: show each under its own box.
                setFieldErrors(data.errors);
                setBanner({ type: "error", text: data.message });
            } else if (err.response) {
                // Any other answer from the server (for example 403 "not allowed").
                setBanner({
                    type: "error",
                    text: data?.message || "Something went wrong. Your entries are still here. Please try again.",
                });
            } else {
                // No answer at all: the connection or the server is down. The form keeps its values
                // and the draft stays saved on this device.
                setBanner({
                    type: "error",
                    text: "Could not reach the server. Your entries are saved on this device. Press Save again when the connection returns.",
                });
            }
        } finally {
            setSubmitting(false);
        }
    };

    // The Cancel button: ask first if anything has been typed, then leave.
    const cancel = () => {
        const hasData = Object.values(values).some((v) => String(v).trim() !== "");
        if (hasData && !window.confirm("Discard this registration? Your unsaved entries will be removed.")) {
            return;
        }
        reset();
        navigate("/");
    };

    // ----- After a successful save: show the beneficiary number -----
    if (saved) {
        return (
            <>
                <Topbar />
                <main className="page">
                    <div className="success-panel">
                        <h2>Beneficiary registered</h2>
                        <div className="beneficiary-number">{saved.beneficiaryNumber}</div>
                        <p>
                            {saved.firstName} {saved.lastName}
                        </p>
                        <div className="form-actions" style={{ justifyContent: "center" }}>
                            <button className="btn-brand" onClick={() => setSaved(null)}>
                                Register another
                            </button>
                            <Link to="/" className="btn-outline">
                                Back to Home
                            </Link>
                        </div>
                    </div>
                </main>
            </>
        );
    }

    // ----- The form -----
    return (
        <>
            <Topbar />
            <main className="page">
                <div className="page-head">
                    <h2>Register Beneficiary</h2>
                    <p>
                        Fields marked <span className="req">*</span> are required.
                    </p>
                </div>

                <div className="form-card">
                    {/* Shown while the device has no connection */}
                    {!online && (
                        <div className="msg error" role="alert">
                            You are offline. Your entries are saved on this device and will still be here when
                            the connection returns.
                        </div>
                    )}

                    {/* Shown when a saved draft was brought back after a refresh or lost session */}
                    {draftRestoredAt && (
                        <div className="draft-note">
                            Your unsaved entries from {formatTime(draftRestoredAt)} were restored.
                            <button type="button" className="link-button" onClick={reset}>
                                Start over
                            </button>
                        </div>
                    )}

                    {/* A message after trying to save (error) */}
                    {banner && (
                        <div className={`msg ${banner.type}`} role="alert">
                            {banner.text}
                        </div>
                    )}

                    {/* The duplicate warning: lists the record that already exists. There is no
              "save anyway" button: a duplicate is a duplicate. */}
                    {duplicates.length > 0 && (
                        <div className="duplicate-box" role="alert">
                            <strong>Already in the register:</strong>
                            <ul>
                                {duplicates.map((d) => (
                                    <li key={d.beneficiaryId}>
                                        {d.beneficiaryNumber}: {d.firstName} {d.lastName}, born {d.dateOfBirth}, {d.phone}
                                    </li>
                                ))}
                            </ul>
                            <div className="field-hint">
                                Check the details above. This person cannot be registered twice.
                            </div>
                        </div>
                    )}

                    {/* noValidate turns off the browser's own pop-up messages so ours show instead */}
                    <form onSubmit={handleSubmit(submit)} noValidate>
                        <div className="row-2">
                            <FormField
                                id="firstName"
                                label="First name"
                                required
                                autoComplete="off"
                                maxLength={50}
                                value={values.firstName}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.firstName}
                            />
                            <FormField
                                id="lastName"
                                label="Last name"
                                required
                                autoComplete="off"
                                maxLength={50}
                                value={values.lastName}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.lastName}
                            />
                        </div>

                        <div className="row-2">
                            <FormField
                                id="dateOfBirth"
                                label="Date of birth"
                                type="date"
                                required
                                min="1900-01-01"
                                max={todayLocal()}
                                value={values.dateOfBirth}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.dateOfBirth}
                            />
                            <FormField
                                id="gender"
                                label="Gender"
                                required
                                options={GENDERS}
                                placeholder="Select gender"
                                value={values.gender}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.gender}
                            />
                        </div>

                        <div className="row-2">
                            <FormField
                                id="phone"
                                label="Phone number"
                                type="tel"
                                required
                                placeholder="0712 345 678"
                                hint="A parent or guardian's number is fine."
                                maxLength={16}
                                value={values.phone}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.phone}
                            />
                            <FormField
                                id="email"
                                label="Email address (optional)"
                                type="email"
                                placeholder="parent@example.com"
                                maxLength={254}
                                value={values.email}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                error={errors.email}
                            />
                        </div>

                        <FormField
                            id="location"
                            label="Location"
                            required
                            placeholder="Village, estate, ward or town"
                            maxLength={100}
                            value={values.location}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.location}
                        />

                        <div className="form-actions">
                            {/* Save is switched off while saving or while offline, to prevent a failed send */}
                            <button type="submit" className="btn-brand" disabled={submitting || !online}>
                                {submitting ? "Saving..." : online ? "Save" : "Waiting for connection..."}
                            </button>
                            <button type="button" className="btn-outline" onClick={cancel}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </>
    );
}