import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import FormField from "../components/FormField";
import useForm from "../useForm";
import {
    passwordChecks,
    validateConfirmPassword,
    validateEmail,
    validateFullName,
    validatePassword,
} from "../validators";
import logo from "../assets/logo.png";
import flag from "../assets/kenya-flag.jpeg";

function validate(values) {
    const errors = {};
    const set = (key, message) => {
        if (message) errors[key] = message;
    };
    set("fullName", validateFullName(values.fullName));
    set("email", validateEmail(values.email));
    set("password", validatePassword(values.password));
    set("confirm", validateConfirmPassword(values.confirm, values.password));
    return errors;
}

export default function Signup() {
    const [banner, setBanner] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const { values, errors, handleChange, handleBlur, handleSubmit, setFieldErrors, reset } =
        useForm({ fullName: "", email: "", password: "", confirm: "" }, validate);

    const submit = async (vals) => {
        setBanner(null);
        setSubmitting(true);
        try {
            const res = await api.post("/api/auth/signup", {
                fullName: vals.fullName.trim(),
                email: vals.email.trim(),
                password: vals.password,
            });
            setBanner({ type: "ok", text: res.data.message });
            reset();
        } catch (err) {
            const status = err.response?.status;
            const data = err.response?.data;
            if (status === 400 && data?.errors) {
                setFieldErrors(data.errors);
                setBanner({ type: "error", text: data.message });
            } else if (status === 409) {
                setFieldErrors({ email: data.message });
            } else if (err.response) {
                setBanner({ type: "error", text: data?.message || "Something went wrong. Please try again." });
            } else {
                setBanner({ type: "error", text: "Could not reach the server. Is the back end running?" });
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-page">
            <main className="auth-card">
                <img className="logo" src={logo} alt="Affecto - Influencing Care" />
                <h1>Create your account</h1>
                <p className="tag">
                    <img className="flag" src={flag} alt="" />
                    <span>Watoto Wasome</span>
                </p>
                <p className="lead">An administrator must approve your account before you can sign in.</p>

                {banner && (
                    <div className={`msg ${banner.type}`} role="alert">
                        {banner.text}
                    </div>
                )}

                <form onSubmit={handleSubmit(submit)} noValidate>
                    <FormField
                        id="fullName"
                        label="Full name"
                        placeholder="First and last name"
                        autoComplete="name"
                        maxLength={100}
                        value={values.fullName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.fullName}
                    />
                    <FormField
                        id="email"
                        label="Email address"
                        type="email"
                        placeholder="you@gmail.com"
                        autoComplete="email"
                        maxLength={254}
                        value={values.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.email}
                    />
                    <FormField
                        id="password"
                        label="Password"
                        type="password"
                        placeholder="Create a password"
                        autoComplete="new-password"
                        maxLength={64}
                        value={values.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.password}
                    >
                        <ul className="checklist">
                            {passwordChecks(values.password).map((check) => (
                                <li key={check.label} className={check.ok ? "ok" : ""}>
                                    {check.ok ? "✓" : "○"} {check.label}
                                </li>
                            ))}
                        </ul>
                    </FormField>
                    <FormField
                        id="confirm"
                        label="Confirm password"
                        type="password"
                        placeholder="Type the password again"
                        autoComplete="new-password"
                        maxLength={64}
                        value={values.confirm}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.confirm}
                    />

                    <div className="links">
            <span>
              Already have an account? <Link to="/login">Sign in</Link>
            </span>
                    </div>

                    <button type="submit" className="go" disabled={submitting}>
                        {submitting ? "Creating account..." : "Sign up"}
                    </button>
                </form>
            </main>
        </div>
    );
}