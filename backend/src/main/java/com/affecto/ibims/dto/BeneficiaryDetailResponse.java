package com.affecto.ibims.dto; // the folder (package) this record lives in

import java.util.List; // an ordered list of items

// The answer for "open one beneficiary's full record".
public record BeneficiaryDetailResponse( // a data-only class
                                         BeneficiaryResponse beneficiary, // the details (full or management version, depending on the role)
                                         String registeredBy, // the staff member who registered the beneficiary (empty for management)
                                         boolean restricted, // true when the viewer is a role that may not see contact details
                                         List<SupportHistoryItem> supportHistory) { // every programme the beneficiary has joined, newest first
} // end of the BeneficiaryDetailResponse record