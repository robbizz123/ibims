package com.affecto.ibims.dto; // the folder (package) this record lives in

import java.time.LocalDate; // a date without a time of day
import java.time.LocalDateTime; // a date with a time of day

// One line of the beneficiary report.
public record BeneficiaryReportRow( // a record is a short way to write a data-only class
                                    String beneficiaryNumber, // for example AFF-2026-000001
                                    String fullName, // first and last name together
                                    String gender, // Female, Male or Other
                                    LocalDate dateOfBirth, // the date of birth
                                    int age, // the age in whole years today
                                    String location, // where the beneficiary lives
                                    String status, // ACTIVE or DEACTIVATED
                                    LocalDateTime registeredOn, // when the record was created
                                    String phone, // the contact phone; null for management
                                    String email) { // the contact email; null for management or when there is none
} // end of the BeneficiaryReportRow record