package com.affecto.ibims.dto; // the folder (package) this record lives in

import com.affecto.ibims.entity.Programme; // the database entity we copy from

import java.time.LocalDate; // a date without a time of day

// What the server sends back about one programme, including its participation totals.
public record ProgrammeResponse( // a record is a short way to write a data-only class
                                 Long programmeId, // the database id
                                 String name, // the programme name
                                 String description, // what it is about (may be empty)
                                 LocalDate startDate, // when it starts
                                 LocalDate endDate, // when it ends (may be empty)
                                 String status, // ACTIVE or CLOSED, written as text
                                 long activeCount, // how many enrolments are currently active
                                 long completedCount, // how many beneficiaries completed it
                                 long withdrawnCount) { // how many beneficiaries withdrew

    // Builds a response from an entity plus the three totals worked out by the service.
    public static ProgrammeResponse from(Programme p, long active, long completed, long withdrawn) { // "static" = no object needed
        return new ProgrammeResponse( // build the record
                p.getProgrammeId(), // copy the id
                p.getName(), // copy the name
                p.getDescription(), // copy the description
                p.getStartDate(), // copy the start date
                p.getEndDate(), // copy the end date
                p.getStatus().name(), // turn the status into plain text
                active, // the active total
                completed, // the completed total
                withdrawn); // the withdrawn total
    } // end of from
} // end of the ProgrammeResponse record