package com.affecto.ibims.dto; // the folder (package) this class lives in

import com.affecto.ibims.enums.EnrolmentStatus; // ACTIVE, COMPLETED or WITHDRAWN
import jakarta.validation.constraints.NotNull; // rule: a value must be present
import jakarta.validation.constraints.PastOrPresent; // rule: a date must not be in the future

import java.time.LocalDate; // a date without a time of day

// The data sent to record that a beneficiary completed or withdrew from a programme.
public class EnrolmentStatusRequest { // a DTO, not a database table

    @NotNull(message = "Choose Completed or Withdrawn") // a new status must be chosen
    private EnrolmentStatus status; // COMPLETED or WITHDRAWN

    @NotNull(message = "Date is required") // the day the change happened
    @PastOrPresent(message = "Date cannot be in the future") // today or earlier
    private LocalDate statusDate; // when the beneficiary completed or withdrew

    public EnrolmentStatus getStatus() { return status; } // read the status
    public void setStatus(EnrolmentStatus status) { this.status = status; } // set the status
    public LocalDate getStatusDate() { return statusDate; } // read the date
    public void setStatusDate(LocalDate statusDate) { this.statusDate = statusDate; } // set the date
} // end of the EnrolmentStatusRequest class