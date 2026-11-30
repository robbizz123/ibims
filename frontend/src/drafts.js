// drafts.js
// Saves what a person has typed into a form on THEIR OWN device, so a network glitch,
// a page refresh or an expired session does not make them start again.
//
// We use localStorage: a small storage area inside the browser that survives refreshes.
// Privacy rules built in:
//   - passwords and other fields listed in "skipFields" are never saved;
//   - a draft older than 24 hours is thrown away;
//   - drafts are cleared when the record is saved, or when the person clicks Log out.

const PREFIX = "ibims:draft:"; // every draft key starts with this, so we can find them all
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Saves the form values under a key such as "5:registerBeneficiary".
export function saveDraft(draftKey, values, skipFields = []) {
    try {
        // Copy only the fields that are allowed to be saved.
        const safe = {};
        Object.keys(values).forEach((field) => {
            if (!skipFields.includes(field)) safe[field] = values[field];
        });
        // JSON.stringify turns the object into text, because localStorage only stores text.
        localStorage.setItem(PREFIX + draftKey, JSON.stringify({ savedAt: Date.now(), values: safe }));
    } catch {
        // Storage may be full or switched off. Drafts are a convenience, so we ignore this.
    }
}

// Returns { savedAt, values } for a saved draft, or null if there is none (or it is too old).
export function loadDraft(draftKey) {
    try {
        const raw = localStorage.getItem(PREFIX + draftKey);
        if (!raw) return null;
        const draft = JSON.parse(raw); // turn the stored text back into an object
        if (!draft.savedAt || Date.now() - draft.savedAt > MAX_AGE_MS) {
            localStorage.removeItem(PREFIX + draftKey); // too old: delete it
            return null;
        }
        return draft;
    } catch {
        return null;
    }
}

// Deletes one draft (used when a record is saved or the person starts over).
export function clearDraft(draftKey) {
    try {
        localStorage.removeItem(PREFIX + draftKey);
    } catch {
        // ignore
    }
}

// Deletes EVERY IBIMS draft on this device (used when someone clicks Log out).
export function clearAllDrafts() {
    try {
        // First collect the keys, then delete them. Deleting while counting would shift the
        // numbering and skip some keys.
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(PREFIX)) keys.push(key);
        }
        keys.forEach((key) => localStorage.removeItem(key));
    } catch {
        // ignore
    }
}