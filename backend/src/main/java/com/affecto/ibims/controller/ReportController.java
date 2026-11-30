package com.affecto.ibims.controller; // the folder (package) this class lives in

import com.affecto.ibims.dto.BeneficiaryReportResponse; // the whole beneficiary report
import com.affecto.ibims.dto.ParticipationReportResponse; // the whole participation report
import com.affecto.ibims.enums.RecordStatus; // beneficiary ACTIVE or DEACTIVATED
import com.affecto.ibims.service.AuditService; // writes the audit log
import com.affecto.ibims.service.ExcelExportService; // builds the Excel files
import com.affecto.ibims.service.ReportService; // gathers the report data
import org.springframework.format.annotation.DateTimeFormat; // tells Spring how dates are written in the address
import org.springframework.http.HttpHeaders; // the labels sent with a web answer
import org.springframework.http.MediaType; // the kind of file being sent
import org.springframework.http.ResponseEntity; // a complete web answer: a status plus a body
import org.springframework.security.core.Authentication; // who is signed in
import org.springframework.web.bind.annotation.GetMapping; // handles GET requests
import org.springframework.web.bind.annotation.RequestMapping; // sets the start of every address here
import org.springframework.web.bind.annotation.RequestParam; // reads a ?name=value from the address
import org.springframework.web.bind.annotation.RestController; // marks this class as a web controller

import java.time.LocalDate; // a date without a time of day

// Receives report requests. Who may call is decided in SecurityConfig (the three staff roles).
// What each role SEES is decided here and in ReportService: management never gets contact details.
@RestController // every method here answers web requests
@RequestMapping("/api/reports") // every address below starts with /api/reports
public class ReportController { // the controller layer of the Reporting module

    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"; // the file type of .xlsx

    private final ReportService reportService; // gathers the data
    private final ExcelExportService excelExportService; // builds the files
    private final AuditService auditService; // writes the audit log

    // Spring supplies the three helpers (constructor injection).
    public ReportController(ReportService reportService, ExcelExportService excelExportService, AuditService auditService) {
        this.reportService = reportService; // keep the report helper
        this.excelExportService = excelExportService; // keep the Excel helper
        this.auditService = auditService; // keep the audit helper
    } // end of the constructor

    // Administrators and programme officers may see contact details; management may not.
    private boolean hasFullAccess(Authentication authentication) { // authentication = who is signed in
        return authentication.getAuthorities().stream() // go through the person's roles
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMINISTRATOR") // an administrator...
                        || a.getAuthority().equals("ROLE_PROGRAMME_OFFICER")); // ...or a programme officer
    } // end of hasFullAccess

    // Wraps file bytes in a web answer that makes the browser download them.
    private ResponseEntity<byte[]> download(byte[] bytes, String fileName) { // the file and its name
        return ResponseEntity.ok() // status 200
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"") // "download this as a file"
                .contentType(MediaType.parseMediaType(XLSX)) // say it is an Excel file
                .body(bytes); // the file itself
    } // end of download

    // GET /api/reports/beneficiaries?programmeId=1&status=ACTIVE&location=kib&from=2026-01-01&to=2026-12-31
    @GetMapping("/beneficiaries") // answers GET /api/reports/beneficiaries
    public BeneficiaryReportResponse beneficiaries( // every filter is optional
                                                    @RequestParam(required = false) Long programmeId, // only people enrolled in this programme
                                                    @RequestParam(required = false) RecordStatus status, // only this record status
                                                    @RequestParam(required = false) String location, // location contains these words
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from, // registered from this day
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to, // registered up to this day
                                                    Authentication authentication) { // who is signed in
        return reportService.beneficiaryReport(programmeId, status, location, from, to, hasFullAccess(authentication)); // the service does the work
    } // end of beneficiaries

    // GET /api/reports/beneficiaries/export  ->  the same report as an Excel file.
    @GetMapping("/beneficiaries/export") // answers GET /api/reports/beneficiaries/export
    public ResponseEntity<byte[]> exportBeneficiaries( // the same filters
                                                       @RequestParam(required = false) Long programmeId,
                                                       @RequestParam(required = false) RecordStatus status,
                                                       @RequestParam(required = false) String location,
                                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                       Authentication authentication) {
        BeneficiaryReportResponse report = reportService.beneficiaryReport( // gather the data
                programmeId, status, location, from, to, hasFullAccess(authentication)); // the same rules as the on-screen report
        String filters = reportService.describeBeneficiaryFilters(programmeId, status, location, from, to); // the filters in words
        byte[] file = excelExportService.beneficiaryReport(report, filters); // build the Excel file
        auditService.log(authentication.getName(), "EXPORT_BENEFICIARY_REPORT", "Report", null); // record who exported it
        return download(file, "ibims-beneficiary-report-" + LocalDate.now() + ".xlsx"); // send it with a dated file name
    } // end of exportBeneficiaries

    // GET /api/reports/participation?programmeId=1&from=2026-01-01&to=2026-12-31
    @GetMapping("/participation") // answers GET /api/reports/participation
    public ParticipationReportResponse participation( // every filter is optional
                                                      @RequestParam(required = false) Long programmeId, // only this programme
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from, // enrolled from this day
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) { // enrolled up to this day
        return reportService.participationReport(programmeId, from, to); // the service does the work
    } // end of participation

    // GET /api/reports/participation/export  ->  the same report as an Excel file.
    @GetMapping("/participation/export") // answers GET /api/reports/participation/export
    public ResponseEntity<byte[]> exportParticipation( // the same filters
                                                       @RequestParam(required = false) Long programmeId,
                                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                       Authentication authentication) {
        ParticipationReportResponse report = reportService.participationReport(programmeId, from, to); // gather the data
        String filters = reportService.describeParticipationFilters(programmeId, from, to); // the filters in words
        byte[] file = excelExportService.participationReport(report, filters); // build the Excel file
        auditService.log(authentication.getName(), "EXPORT_PARTICIPATION_REPORT", "Report", null); // record who exported it
        return download(file, "ibims-participation-report-" + LocalDate.now() + ".xlsx"); // send it with a dated file name
    } // end of exportParticipation
} // end of the ReportController class