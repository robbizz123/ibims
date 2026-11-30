package com.affecto.ibims.dto; // the folder (package) this class lives in

import jakarta.validation.constraints.NotNull; // rule: a value must be present
import jakarta.validation.constraints.PastOrPresent; // rule: a date must not be in the future

import java.time.LocalDate; // a date without a time of day

// The data sent to enrol a beneficiary in a programme. The programme comes from the address.
public class EnrolmentRequest { // a DTO, not a database table

    @NotNull(message = "Choose a beneficiary") // a beneficiary must be chosen
    private Long beneficiaryId; // the database id of the beneficiary to enrol

    @NotNull(message = "Enrolment date is required") // the date must be given
    @PastOrPresent(message = "Enrolment date cannot be in the future") // today or earlier
    private LocalDate enrolmentDate; // the day the beneficiary joined the programme

    public Long getBeneficiaryId() { return beneficiaryId; } // read the beneficiary id
    public void setBeneficiaryId(Long beneficiaryId) { this.beneficiaryId = beneficiaryId; } // set the beneficiary id
    public LocalDate getEnrolmentDate() { return enrolmentDate; } // read the enrolment date
    public void setEnrolmentDate(LocalDate enrolmentDate) { this.enrolmentDate = enrolmentDate; } // set the enrolment date
} // end of the EnrolmentRequest class