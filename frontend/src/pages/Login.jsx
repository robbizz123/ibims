import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import FormField from "../components/FormField";
import useForm from "../useForm";
import { validateEmail, validateRequired } from "../validators";
import logo from "../assets/logo.png";
import flag from "../assets/kenya-flag.jpeg";

function validate(values) {
    const errors = {};
    const emailError = validateEmail(values.email);
    if (emailError) errors.email = emailError;
    const passwordError = validateRequired(values.password, "Password");
    if (passwordError) errors.password = passwordError;
    return errors;
}

export default function Login() {
    const { login, expired } = useAuth();
    const navigate = useNavigate();
    const [banner, setBanner] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const { values, errors, handleChange, handleBlur, handleSubmit } = useForm(
        { email: "", password: "" },
        validate
    );

    const submit = async (vals) => {
        setBanner("");
        setSubmitting(true);
        try {
            await login(vals.email.trim(), vals.password);
            navigate("/");
        } catch (err) {
            if (err.response) {
                setBanner(err.response.data?.message || "Something went wrong. Please try again.");
            } else {
                setBanner("Could not reach the server. Is the back end running?");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const forgot = (e) => {
        e.preventDefault();
        setBanner("Password reset is coming soon. For now, please ask your administrator for help.");
    };

    return (
        <div className="auth-page">
            <main className="auth-card">
                <img className="logo" src={logo} alt="Affecto - Influencing Care" />
                <h1>Welcome Back!</h1>
                <p className="tag">
                    <img className="flag" src={flag} alt="" />
                    <span>Watoto Wasome</span>
                </p>
                <p className="lead">Please sign in below.</p>

                {expired && !banner && (
                    <div className="msg error">Your session expired. Please sign in again.</div>
                )}
                {banner && (
                    <div className="msg error" role="alert">
                        {banner}
                    </div>
                )}

                <form onSubmit={handleSubmit(submit)} noValidate>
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
                        placeholder="Enter password"
                        autoComplete="current-password"
                        value={values.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.password}
                    />

                    <div className="links">
                        <a href="#forgot" onClick={forgot}>
                            Forgot password?
                        </a>
                        <span>
              Don’t have an account? <Link to="/signup">Sign up</Link>
            </span>
                    </div>

                    <button type="submit" className="go" disabled={submitting}>
                        {submitting ? "Signing in..." : "Sign in"}
                    </button>
                </form>
            </main>
        </div>
    );
}