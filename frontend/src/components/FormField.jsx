// FormField.jsx: one labelled form box with its error message.
// It draws a normal input, a drop-down list, or a taller text area, so every form looks the same.
// Drop-down options can be plain text ("Female") or { value, label } pairs (value 3, label "School Feeding").

export default function FormField({ // the component, with the settings it accepts
                                      id, // the field's name; also used to find the box when we move the cursor to it
                                      label, // the text above the box
                                      type = "text", // the kind of input: text, email, password, date, tel, ...
                                      value, // the box's current value
                                      onChange, // runs when the person types or selects
                                      onBlur, // runs when the person leaves the box
                                      error, // the error message to show (empty when fine)
                                      hint, // small helper text under the box when there is no error
                                      required = false, // true shows the red asterisk
                                      options, // a list of choices; makes this a drop-down
                                      multiline = false, // true makes this a taller text area
                                      rows = 4, // how many lines tall the text area is
                                      placeholder, // the grey example text inside the box (or the empty first choice of a drop-down)
                                      children, // anything extra shown under the box (for example a checklist)
                                      ...rest // any other attribute, such as maxLength or autoComplete
                                  }) { // start of the component
    const shared = { // settings that every kind of box has in common
        id, // the box's id
        name: id, // the box's name (same as the id)
        value, // the current value
        onChange, // the change handler
        onBlur, // the leave handler
        className: error ? "invalid" : "", // the "invalid" class gives the red border
        "aria-invalid": error ? "true" : "false", // tells screen readers the box has a problem
        "aria-describedby": error ? `${id}-error` : undefined, // links the box to its error message
        "aria-required": required ? "true" : undefined, // tells screen readers the box is required
    }; // end of the shared settings

    let control; // will hold the box we draw
    if (options) { // a list of options was given
        control = ( // draw a drop-down list
            <select {...shared} {...rest}>
                {/* the first, empty choice */}
                <option value="">{placeholder || "Select..."}</option>
                {/* one choice per option */}
                {options.map((option) => {
                    const optionValue = typeof option === "string" ? option : option.value; // what the form stores
                    const optionLabel = typeof option === "string" ? option : option.label; // what the person reads
                    return (
                        <option key={optionValue} value={optionValue}>
                            {optionLabel}
                        </option>
                    );
                })}
            </select>
        ); // end of the drop-down
    } else if (multiline) { // a taller text area was asked for
        control = <textarea rows={rows} placeholder={placeholder} {...shared} {...rest} />; // draw a text area
    } else { // otherwise a normal input box
        control = <input type={type} placeholder={placeholder} {...shared} {...rest} />; // draw an input
    } // end of the choice

    return ( // what the component draws
        <div className="field">
            {/* the label, with a red asterisk when required */}
            <label htmlFor={id}>
                {label}
                {required && <span className="req"> *</span>}
            </label>
            {/* the box itself */}
            {control}
            {/* the error message, shown only when there is one */}
            {error && (
                <div id={`${id}-error`} className="field-error" role="alert">
                    {error}
                </div>
            )}
            {/* the helper text, shown only when there is no error */}
            {!error && hint && <div className="field-hint">{hint}</div>}
            {/* anything extra placed between the FormField tags */}
            {children}
        </div>
    ); // end of the return
} // end of the FormField component