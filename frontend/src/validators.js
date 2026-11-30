// validators.js
// Reusable checks for form fields. Every function returns an EMPTY string when the value
// is fine, or a message that says exactly what is wrong. The server repeats the same
// rules (two-layer validation), so keep the two in step.

// ---------- Patterns (regular expressions) ----------
// A regular expression describes the shape that text must have.
// ^ = start of text, $ = end of text, + = one or more, * = any number, {2,} = at least 2.

// Email: name part, one @, domain (with optional sub-domains), then an ending like .com.
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Names: start with a letter (any language), then letters, spaces, ' . or -.
// \p{L} = any letter; the "u" at the end switches on that letter support.
const NAME_RE = /^\p{L}[\p{L}' .-]*$/u;

// Kenyan mobile: 07xx, 01xx, 2547xx, 2541xx or +2547xx / +2541xx followed by 8 more digits.
const PHONE_RE = /^(?:\+254|254|0)[17]\d{8}$/;

// ---------- Basic checks ----------

// A field must not be empty.
export function validateRequired(value, label) {
    if (value === undefined || value === null || String(value).trim() === "") {
        return `${label} is required`;
    }
    return "";
}

// Email, required. Each step tells the person exactly what is missing.
export function validateEmail(value) {
    const email = (value || "").trim();
    if (!email) return "Email is required";
    if (/\s/.test(email)) return "Email cannot contain spaces";
    if (!email.includes("@")) return "Email must contain an @ symbol, for example name@example.com";
    if (email.split("@").length > 2) return "Email can only contain one @ symbol";
    const [local, domain] = email.split("@"); // the part before and after the @
    if (!local) return "Add the part before the @, for example name@example.com";
    if (!domain) return "Add the part after the @, for example name@example.com";
    if (!domain.includes(".")) return "The email domain looks incomplete, for example example.com";
    if (email.length > 254) return "Email is too long";
    if (!EMAIL_RE.test(email)) return "Enter a valid email address, for example name@example.com";
    return "";
}

// Email, optional: an empty box is fine; if something is typed it must be a valid email.
export function validateOptionalEmail(value) {
    if (!value || !value.trim()) return "";
    return validateEmail(value);
}

// ---------- Names ----------

// A full name (used on the sign-up form).
export function validateFullName(value) {
    const name = (value || "").trim();
    if (!name) return "Full name is required";
    if (name.length < 2) return "Full name must be at least 2 characters";
    if (name.length > 100) return "Full name must be 100 characters or fewer";
    if (!NAME_RE.test(name)) {
        return "Full name can only contain letters, spaces, hyphens, apostrophes and full stops";
    }
    return "";
}

// One part of a name (used for first name and last name). "label" is the field's name.
export function validatePersonName(value, label) {
    const name = (value || "").trim();
    if (!name) return `${label} is required`;
    if (name.length < 2) return `${label} must be at least 2 characters`;
    if (name.length > 50) return `${label} must be 50 characters or fewer`;
    if (!NAME_RE.test(name)) {
        return `${label} can only contain letters, spaces, hyphens, apostrophes and full stops`;
    }
    return "";
}

// ---------- Passwords ----------

// The list of password rules, each with a yes/no result. The sign-up page shows this as a
// checklist that ticks off while the person types.
export function passwordChecks(value) {
    const v = value || "";
    return [
        { label: "At least 8 characters", ok: v.length >= 8 },
        { label: "An uppercase letter (A-Z)", ok: /[A-Z]/.test(v) },
        { label: "A lowercase letter (a-z)", ok: /[a-z]/.test(v) },
        { label: "A number (0-9)", ok: /\d/.test(v) },
        { label: "A symbol, for example ! @ # $", ok: /[^A-Za-z0-9]/.test(v) },
    ];
}

// Returns the FIRST rule that is not met, as a sentence.
export function validatePassword(value) {
    const v = value || "";
    if (!v) return "Password is required";
    if (v.length < 8) return "Password must be at least 8 characters";
    if (v.length > 64) return "Password must be 64 characters or fewer";
    if (!/[A-Z]/.test(v)) return "Password must include an uppercase letter";
    if (!/[a-z]/.test(v)) return "Password must include a lowercase letter";
    if (!/\d/.test(v)) return "Password must include a number";
    if (!/[^A-Za-z0-9]/.test(v)) return "Password must include a symbol, for example ! @ # $";
    return "";
}

// The "confirm password" box must be filled and must match the password.
export function validateConfirmPassword(value, password) {
    if (!value) return "Please confirm your password";
    if (value !== password) return "Passwords do not match";
    return "";
}

// ---------- Phone numbers and numbers ----------

// Kenyan numbers: 0712 345 678, 0112 345 678, +254 712 345 678 or 254712345678.
// Spaces are allowed while typing; we remove them before checking.
export function validatePhone(value, { required = true } = {}) {
    const raw = (value || "").trim();
    if (!raw) return required ? "Phone number is required" : "";
    if (/[^\d\s+]/.test(raw)) return "Phone number can only contain digits, spaces and a leading +";
    const phone = raw.replace(/\s+/g, ""); // remove all spaces
    if (phone.indexOf("+") > 0) return "The + can only be at the start of the phone number";
    if (!PHONE_RE.test(phone)) {
        return "Enter a valid Kenyan number, for example 0712 345 678 or +254 712 345 678";
    }
    return "";
}

// A numeric field with optional limits: validateNumber(v, { label: "Age", min: 0, max: 120 }).
export function validateNumber(
    value,
    { label = "Value", min, max, integer = false, required = true } = {}
) {
    const raw = String(value ?? "").trim();
    if (!raw) return required ? `${label} is required` : "";
    if (!/^-?\d+(\.\d+)?$/.test(raw)) return `${label} must be a number`;
    const n = Number(raw); // turn the text into a real number
    if (integer && !Number.isInteger(n)) return `${label} must be a whole number`;
    if (min !== undefined && n < min) return `${label} must be at least ${min}`;
    if (max !== undefined && n > max) return `${label} must be at most ${max}`;
    return "";
}

// ---------- Dates, choices and plain text ----------

// Date of birth from a date box, which gives text like "2012-05-14".
export function validateDateOfBirth(value) {
    if (!value) return "Date of birth is required";
    const date = new Date(`${value}T00:00:00`); // read the date as local midnight
    if (Number.isNaN(date.getTime())) return "Enter a valid date";
    const today = new Date();
    today.setHours(0, 0, 0, 0); // today at midnight, so only the date is compared
    if (date > today) return "Date of birth cannot be in the future";
    if (date.getFullYear() < 1900) return "Date of birth cannot be before 1900";
    return "";
}

// The value must be one of the allowed choices, for example gender.
export function validateChoice(value, allowed, label) {
    if (!value) return `${label} is required`;
    if (!allowed.includes(value)) return `Choose a valid ${label.toLowerCase()}`;
    return "";
}

// Plain text with a minimum and maximum length, for example a location.
export function validateTextLength(value, { label, min = 2, max = 100 }) {
    const text = (value || "").trim();
    if (!text) return `${label} is required`;
    if (text.length < min) return `${label} must be at least ${min} characters`;
    if (text.length > max) return `${label} must be ${max} characters or fewer`;
    return "";
}