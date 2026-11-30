package com.affecto.ibims.dto; // the folder (package) this record lives in

import java.time.LocalDate; // a date without a time of day

// One line of a beneficiary's support history: one programme they joined.
public record SupportHistoryItem( // a record is a short way to write a data-only class
                                  Long enrolmentId, // the enrolment's database id (used as a unique key on the screen)
                                  Long programmeId, // the programme's database id (used for the link to the programme page)
                                  String programmeName, // the programme's name, for example "School Feeding 2026"
                                  LocalDate enrolmentDate, // the day the beneficiary joined
                                  String status, // ACTIVE, COMPLETED or WITHDRAWN, written as text
                                  LocalDate statusDate) { // the day the current status began
} // end of the SupportHistoryItem record