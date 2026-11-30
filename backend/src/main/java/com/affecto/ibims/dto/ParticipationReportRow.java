package com.affecto.ibims.dto; // the folder (package) this record lives in

// One line of the participation report: one programme and its counts by status.
public record ParticipationReportRow( // a data-only class
                                      Long programmeId, // the programme's database id
                                      String programmeName, // the programme's name
                                      String programmeStatus, // ACTIVE or CLOSED
                                      long active, // enrolments currently active
                                      long completed, // enrolments completed
                                      long withdrawn, // enrolments withdrawn
                                      long total, // all enrolments of this programme in the chosen period
                                      Double completionRate) { // completed / (completed + withdrawn) as a percentage; null when nobody has finished yet
} // end of the ParticipationReportRow record