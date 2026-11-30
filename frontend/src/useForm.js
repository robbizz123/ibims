// useForm.js
// A reusable "hook" that looks after one form: the values, the error messages,
// which boxes the person has visited ("touched"), and (optionally) the saved draft.
//
// How errors behave:
//   - A box shows an error only after the person leaves it (blur) or presses Save.
//   - After that, it re-checks live while the person fixes it.
//
// Draft saving (optional third argument):
//   useForm(initialValues, validate, { draftKey: "5:registerBeneficiary", skipFields: ["password"] })
//   - every change is saved on this device;
//   - when the form opens again, the saved values are restored;
//   - reset() clears the form AND the saved draft.

import { useState } from "react";
import { clearDraft, loadDraft, saveDraft } from "./drafts";

export default function useForm(initialValues, validate, options = {}) {
    // draftKey = where to save the draft (leave out for no drafts)
    // skipFields = fields that must never be saved (for example passwords)
    const { draftKey, skipFields = [] } = options;

    // Look for a saved draft once, when the form first appears.
    // useState(() => ...) with a function runs that function only the first time.
    const [restored] = useState(() => (draftKey ? loadDraft(draftKey) : null));

    // Start with the saved values if a draft exists, otherwise with the empty form.
    const [values, setValues] = useState(() =>
        restored ? { ...initialValues, ...restored.values } : initialValues
    );
    const [errors, setErrors] = useState({}); // field name -> error message
    const [touched, setTouched] = useState({}); // field name -> true once visited
    const [draftRestoredAt, setDraftRestoredAt] = useState(restored ? restored.savedAt : null);

    // Runs on every keystroke or selection in any box.
    const handleChange = (e) => {
        const { name, value } = e.target; // which box changed and its new value
        const next = { ...values, [name]: value }; // a copy of the values with this one changed
        setValues(next);

        // Save the draft (never including the skipped fields).
        if (draftKey) saveDraft(draftKey, next, skipFields);

        // Re-check the boxes the person has already visited, so messages update live.
        const found = validate(next);
        setErrors((prev) => {
            const updated = { ...prev };
            Object.keys(touched).forEach((key) => {
                updated[key] = found[key];
            });
            return updated;
        });
    };

    // Runs when the person leaves a box: mark it visited and check it.
    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched((prev) => ({ ...prev, [name]: true }));
        const found = validate(values);
        setErrors((prev) => ({ ...prev, [name]: found[name] }));
    };

    // Wraps the page's own submit function. It checks EVERY field first; if anything is
    // wrong it shows all the messages and puts the cursor in the first bad box.
    const handleSubmit = (onValid) => (e) => {
        e.preventDefault(); // stop the browser from reloading the page
        const found = validate(values);

        // Mark every box as visited so all its messages can show.
        const allTouched = {};
        Object.keys(values).forEach((key) => {
            allTouched[key] = true;
        });
        setTouched(allTouched);
        setErrors(found);

        // Find the first box (in form order) that has an error and put the cursor there.
        const first = Object.keys(values).find((key) => found[key]);
        if (first) {
            const element = document.getElementById(first);
            if (element) element.focus();
            return; // nothing is sent to the server
        }
        onValid(values); // all good: run the page's submit function
    };

    // Shows error messages that came back from the SERVER, each under its own box.
    const setFieldErrors = (serverErrors) => {
        setTouched((prev) => {
            const next = { ...prev };
            Object.keys(serverErrors).forEach((key) => {
                next[key] = true;
            });
            return next;
        });
        setErrors((prev) => ({ ...prev, ...serverErrors }));
        const first = Object.keys(serverErrors)[0];
        if (first) {
            const element = document.getElementById(first);
            if (element) element.focus();
        }
    };

    // Empties the form, the errors and the saved draft.
    const reset = () => {
        setValues(initialValues);
        setErrors({});
        setTouched({});
        setDraftRestoredAt(null);
        if (draftKey) clearDraft(draftKey);
    };

    return {
        values,
        errors,
        handleChange,
        handleBlur,
        handleSubmit,
        setFieldErrors,
        reset,
        draftRestoredAt, // when the restored draft was saved (or null if nothing was restored)
    };
}