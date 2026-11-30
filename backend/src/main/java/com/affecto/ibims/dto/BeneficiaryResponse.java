package com.affecto.ibims.dto; // the package (folder) this class belongs to

import com.affecto.ibims.entity.Beneficiary; // the database entity we copy the data from

import java.time.LocalDate; // a date without a time of day, used for the date of birth
import java.time.LocalDateTime; // a date with a time of day, used for when the record was created

/**
 * BeneficiaryResponse is what the server sends BACK to the screen about a beneficiary.
 * We send this instead of the database entity so we control exactly which fields leave the server.
 * A "record" is a short way to write a class that only holds data.
 */
public record BeneficiaryResponse( // the parts of the record are listed in the brackets below
                                   Long beneficiaryId, // the database id, used in addresses like /beneficiaries/5
                                   String beneficiaryNumber, // the number people see, for example AFF-2026-000001
                                   String firstName, // the beneficiary's first name
                                   String lastName, // the beneficiary's last name
                                   LocalDate dateOfBirth, // the date of birth, needed for age-based decisions and reports
                                   String gender, // Female, Male or Other
                                   String phone, // the contact phone number; stays empty (null) for management
                                   String email, // the contact email; stays empty (null) for management
                                   String location, // the village, estate, ward or town
                                   String status, // ACTIVE or DEACTIVATED, written as text
                                   LocalDateTime createdAt) { // when the record was created; the bracket closes the part list

    // FULL version: every field. Used for administrators and programme officers.
    public static BeneficiaryResponse from(Beneficiary b) { // "static" = callable without creating an object first
        return new BeneficiaryResponse( // build the response object
                b.getBeneficiaryId(), // copy the id
                b.getBeneficiaryNumber(), // copy the beneficiary number
                b.getFirstName(), // copy the first name
                b.getLastName(), // copy the last name
                b.getDateOfBirth(), // copy the date of birth
                b.getGender(), // copy the gender
                b.getPhone(), // copy the phone number
                b.getEmail(), // copy the email
                b.getLocation(), // copy the location
                b.getStatus().name(), // turn the status into plain text such as "ACTIVE"
                b.getCreatedAt()); // copy the creation time, then finish the call
    } // end of the from method

    // MANAGEMENT version: what a manager needs for decisions and reports, and nothing more.
    // Phone and email are left out because managers have no need to contact beneficiaries.
    // The values are never sent, so they cannot be seen even by inspecting the network traffic.
    public static BeneficiaryResponse restricted(Beneficiary b) { // same shape, fewer values
        return new BeneficiaryResponse( // build the response object
                b.getBeneficiaryId(), // copy the id
                b.getBeneficiaryNumber(), // copy the beneficiary number
                b.getFirstName(), // copy the first name
                b.getLastName(), // copy the last name
                b.getDateOfBirth(), // date of birth IS included: managers use it for age-based decisions
                b.getGender(), // copy the gender
                null, // phone is NOT sent to management
                null, // email is NOT sent to management
                b.getLocation(), // copy the location
                b.getStatus().name(), // turn the status into plain text
                b.getCreatedAt()); // copy the creation time, then finish the call
    } // end of the restricted method
} // end of the BeneficiaryResponse record