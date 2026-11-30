package com.affecto.ibims.dto; // the folder (package) this class lives in

import com.affecto.ibims.enums.ProgrammeStatus; // ACTIVE or CLOSED
import jakarta.validation.constraints.NotBlank; // rule: text must not be empty
import jakarta.validation.constraints.NotNull; // rule: a value must be present
import jakarta.validation.constraints.Size; // rule: text length limits

import java.time.LocalDate; // a date without a time of day

// The data the programme form sends. A DTO: it carries data, it is not a database table.
public class ProgrammeRequest { // server half of the two-layer validation

    @NotBlank(message = "Programme name is required") // the name must be filled in
    @Size(min = 3, max = 100, message = "Programme name must be between 3 and 100 characters") // sensible length
    private String name; // for example "School Feeding 2026"

    @Size(max = 1000, message = "Description must be 1000 characters or fewer") // optional, but not too long
    private String description; // what the programme is about

    @NotNull(message = "Start date is required") // every programme needs a start date
    private LocalDate startDate; // when the programme starts

    private LocalDate endDate; // optional: when it ends (checked against the start date in the service)

    private ProgrammeStatus status; // optional: ACTIVE or CLOSED (empty on create means ACTIVE)

    public String getName() { return name; } // read the name
    public void setName(String name) { this.name = name; } // set the name
    public String getDescription() { return description; } // read the description
    public void setDescription(String description) { this.description = description; } // set the description
    public LocalDate getStartDate() { return startDate; } // read the start date
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; } // set the start date
    public LocalDate getEndDate() { return endDate; } // read the end date
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; } // set the end date
    public ProgrammeStatus getStatus() { return status; } // read the status
    public void setStatus(ProgrammeStatus status) { this.status = status; } // set the status
} // end of the ProgrammeRequest class