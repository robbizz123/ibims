package com.affecto.ibims.dto;

// Annotations (labels starting with @) from the Jakarta Validation library.
// Each one is a rule that Spring checks automatically before our code runs.
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * SignupRequest is a DTO (Data Transfer Object): a plain class that carries the
 * data sent by the sign-up form to the server. It is NOT a database table.
 *
 * The rules below are the SERVER side of our two-layer validation:
 *  1. React checks the same rules first, so users get instant feedback.
 *  2. The server checks them again, so nobody can skip the form and send bad data
 *     directly (for example with curl).
 */
public class SignupRequest {

    // The name must not be empty, must be 2-100 characters long, and may only contain
    // letters of any language, spaces, hyphens, apostrophes and full stops.
    // In the pattern: ^ = start of text, \\p{L} = any letter, [...]* = any number of the
    // listed characters, $ = end of text. (In Java text a backslash is written twice.)
    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters")
    @Pattern(regexp = "^\\p{L}[\\p{L}' .-]*$",
            message = "Full name can only contain letters, spaces, hyphens, apostrophes and full stops")
    private String fullName;

    // The email must have: a name part, one @, a domain, and an ending such as .com or .local.
    // [A-Za-z0-9._%+-]+ = the part before the @
    // [A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)* = the domain and any subdomains
    // \\.[A-Za-z]{2,} = a final dot followed by at least 2 letters
    @NotBlank(message = "Email is required")
    @Size(max = 254, message = "Email is too long")
    @Pattern(regexp = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$",
            message = "Enter a valid email address, for example name@example.com")
    private String email;

    // The password must be 8-64 characters and contain a lowercase letter, an uppercase
    // letter, a digit and a symbol. Each (?=.*...) is a "look-ahead": it checks that the
    // text contains that kind of character somewhere, without using it up.
    // The maximum of 64 keeps us safely under the limit of the BCrypt scrambling method.
    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 64, message = "Password must be between 8 and 64 characters")
    @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).*$",
            message = "Password must include an uppercase letter, a lowercase letter, a number and a symbol")
    private String password;

    // Getters read a field and setters change it. Spring uses them to fill this object
    // from the JSON that the sign-up form sends.
    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}