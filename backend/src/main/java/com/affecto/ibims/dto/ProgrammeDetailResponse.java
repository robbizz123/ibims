package com.affecto.ibims.dto; // the folder (package) this record lives in

import java.util.List; // an ordered list of items

// The answer for "open one programme": its details and totals, plus everyone enrolled in it.
public record ProgrammeDetailResponse( // a data-only class
                                       ProgrammeResponse programme, // the programme's details and totals
                                       List<ParticipantResponse> participants) { // every enrolment in this programme
} // end of the ProgrammeDetailResponse record