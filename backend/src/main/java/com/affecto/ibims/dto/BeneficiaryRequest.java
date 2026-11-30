package com.affecto.ibims.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * BeneficiaryRequest carries the data sent by the registration form.
 * It is a DTO (Data Transfer Object), not a database table.
 *
 * These rules are the SERVER half of our two-layer validation. The React form checks
 * the same rules first for instant feedback; the server checks again so bad data can
 * never get in, even if someone bypasses the form.
 */
public class BeneficiaryRequest {

    // Names: required, 2-50 characters, letters of any language plus spaces, hyphens,
    // apostrophes and full stops. (\\p{L} = any letter; in Java text a backslash is doubled.)
    @NotBlank(message = "First name is required")
    @Size(min = 2, max = 50, message = "First name must be between 2 and 50 characters")
    @Pattern(regexp = "^\\p{L}[\\p{L}' .-]*$",
            message = "First name can only contain letters, spaces, hyphens, apostrophes and full stops")
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Size(min = 2, max = 50, message = "Last name must be between 2 and 50 characters")
    @Pattern(regexp = "^\\p{L}[\\p{L}' .-]*$",
            message = "Last name can only contain letters, spaces, hyphens, apostrophes and full stops")
    private String lastName;

    // Date of birth: required and in the past. JSON sends it as text like "2012-05-14"
    // (year-month-day) and Spring turns it into a LocalDate.
    @NotNull(message = "Date of birth is required")
    @PastOrPresent(message = "Date of birth cannot be in the future")
    private LocalDate dateOfBirth;

    // Gender: only these three exact choices are accepted.
    @NotBlank(message = "Gender is required")
    @Pattern(regexp = "^(Female|Male|Other)$", message = "Choose Female, Male or Other")
    private String gender;

    // Phone: a Kenyan mobile number written as 0712345678, 0112345678, 254712345678 or
    // +254712345678. The form removes spaces before sending.
    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^(?:\\+254|254|0)[17]\\d{8}$",
            message = "Enter a valid Kenyan number, for example 0712 345 678 or +254 712 345 678")
    private String phone;

    // Email is OPTIONAL. The pattern accepts either an empty value (^$) OR a proper email
    // (the part before @, one @, a domain, and an ending such as .com).
    @Size(max = 254, message = "Email is too long")
    @Pattern(regexp = "^$|^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$",
            message = "Enter a valid email address, for example name@example.com")
    private String email;

    // Location: free text, 2-100 characters (a village, estate, ward or town).
    @NotBlank(message = "Location is required")
    @Size(min = 2, max = 100, message = "Location must be between 2 and 100 characters")
    private String location;

    // Getters read a field and setters change it. Spring uses them to fill this object
    // from the JSON that the form sends.
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
}