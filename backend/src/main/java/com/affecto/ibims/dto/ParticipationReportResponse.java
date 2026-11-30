package com.affecto.ibims.dto; // the folder (package) this record lives in

import java.time.LocalDateTime; // a date with a time of day
import java.util.List; // an ordered list of items

// The whole participation report: one row per programme plus the overall totals.
public record ParticipationReportResponse( // a data-only class
                                           List<ParticipationReportRow> rows, // one row per programme
                                           long totalActive, // active enrolments across all rows
                                           long totalCompleted, // completed enrolments across all rows
                                           long totalWithdrawn, // withdrawn enrolments across all rows
                                           long total, // all enrolments across all rows
                                           Double overallCompletionRate, // the completion rate across all rows; null when nobody has finished yet
                                           LocalDateTime generatedAt) { // when the report was produced
} // end of the ParticipationReportResponse record