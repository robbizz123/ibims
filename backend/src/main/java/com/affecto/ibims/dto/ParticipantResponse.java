package com.affecto.ibims.dto; // the folder (package) this record lives in

import com.affecto.ibims.entity.Enrolment; // the database entity we copy from

import java.time.LocalDate; // a date without a time of day

// One line in a programme's participant list: the beneficiary plus their enrolment details.
// It carries no phone, email or date of birth, so it is safe to show to every role.
public record ParticipantResponse( // a data-only class
                                   Long enrolmentId, // the enrolment's database id (used to change its status)
                                   Long beneficiaryId, // the beneficiary's database id (used for the link to their record)
                                   String beneficiaryNumber, // for example AFF-2026-000001
                                   String firstName, // the beneficiary's first name
                                   String lastName, // the beneficiary's last name
                                   String location, // where the beneficiary lives
                                   LocalDate enrolmentDate, // when they joined the programme
                                   String status, // ACTIVE, COMPLETED or WITHDRAWN, written as text
                                   LocalDate statusDate) { // when the current status began

    // Builds a response from an enrolment. It must run while the database session is open.
    public static ParticipantResponse from(Enrolment e) { // "static" = no object needed
        return new ParticipantResponse( // build the record
                e.getEnrolmentId(), // copy the enrolment id
                e.getBeneficiary().getBeneficiaryId(), // the linked beneficiary's id
                e.getBeneficiary().getBeneficiaryNumber(), // the linked beneficiary's number
                e.getBeneficiary().getFirstName(), // the linked beneficiary's first name
                e.getBeneficiary().getLastName(), // the linked beneficiary's last name
                e.getBeneficiary().getLocation(), // the linked beneficiary's location
                e.getEnrolmentDate(), // copy the enrolment date
                e.getStatus().name(), // turn the status into plain text
                e.getStatusDate()); // copy the status date
    } // end of from
} // end of the ParticipantResponse record