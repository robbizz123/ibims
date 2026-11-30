package com.affecto.ibims.dto; // the folder (package) this record lives in

import java.time.LocalDateTime; // a date with a time of day
import java.util.List; // an ordered list of items
import java.util.Map; // pairs of name -> value

// The whole beneficiary report: every row plus the summary counts.
public record BeneficiaryReportResponse( // a data-only class
                                         List<BeneficiaryReportRow> rows, // one row per beneficiary that matches the filters
                                         long total, // how many beneficiaries matched
                                         Map<String, Long> byGender, // count per gender, for example Female -> 12
                                         Map<String, Long> byAgeBand, // count per age band, for example 5-12 -> 9
                                         boolean includesContacts, // true when phone and email are included (not for management)
                                         LocalDateTime generatedAt) { // when the report was produced
} // end of the BeneficiaryReportResponse record