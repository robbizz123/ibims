package com.affecto.ibims.service; // the folder (package) this class lives in

import com.affecto.ibims.dto.BeneficiaryReportResponse; // the whole beneficiary report
import com.affecto.ibims.dto.BeneficiaryReportRow; // one line of the beneficiary report
import com.affecto.ibims.dto.ParticipationReportResponse; // the whole participation report
import com.affecto.ibims.dto.ParticipationReportRow; // one line of the participation report
import org.apache.poi.ss.usermodel.Cell; // one cell of a sheet
import org.apache.poi.ss.usermodel.FillPatternType; // how a cell background is filled
import org.apache.poi.ss.usermodel.Font; // the letters' look
import org.apache.poi.ss.usermodel.IndexedColors; // ready-made colours
import org.apache.poi.ss.usermodel.Row; // one row of a sheet
import org.apache.poi.ss.usermodel.Sheet; // one tab of the workbook
import org.apache.poi.ss.util.CellRangeAddress; // a block of cells, used for the filter arrows
import org.apache.poi.xssf.usermodel.XSSFCellStyle; // the look of a cell (.xlsx version)
import org.apache.poi.xssf.usermodel.XSSFColor; // a custom colour
import org.apache.poi.xssf.usermodel.XSSFWorkbook; // a whole Excel file (.xlsx version)
import org.springframework.stereotype.Service; // marks this class as a service

import java.io.ByteArrayOutputStream; // collects the file's bytes in memory
import java.io.IOException; // the error Java may raise while writing
import java.time.LocalDateTime; // a date with a time of day
import java.time.format.DateTimeFormatter; // writes dates in a chosen style
import java.util.Map; // pairs of name -> value

// Turns the finished reports into Excel (.xlsx) files with Apache POI.
// Column widths are set by hand (not auto-sized) because auto-sizing needs fonts that a
// server or Docker container may not have.
@Service // tells Spring to create one of these and hand it to whoever needs it
public class ExcelExportService { // the export part of the Reporting module

    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"); // how times are written
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyy-MM-dd"); // how dates are written

    // ----- Small helpers -----

    // The look of header cells: Affecto navy background, bold white letters.
    private XSSFCellStyle headerStyle(XSSFWorkbook workbook) { // workbook = the file being built
        XSSFCellStyle style = workbook.createCellStyle(); // a new, empty style
        style.setFillForegroundColor(new XSSFColor(new byte[] {(byte) 0x2B, (byte) 0x2D, (byte) 0x6E}, null)); // the navy colour #2B2D6E
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND); // fill the whole cell with that colour
        Font font = workbook.createFont(); // a new font
        font.setBold(true); // bold letters
        font.setColor(IndexedColors.WHITE.getIndex()); // white letters
        style.setFont(font); // use the font in the style
        return style; // hand the style back
    } // end of headerStyle

    // The look of the report title: big bold letters.
    private XSSFCellStyle titleStyle(XSSFWorkbook workbook) { // workbook = the file being built
        XSSFCellStyle style = workbook.createCellStyle(); // a new, empty style
        Font font = workbook.createFont(); // a new font
        font.setBold(true); // bold letters
        font.setFontHeightInPoints((short) 14); // 14 points tall
        style.setFont(font); // use the font in the style
        return style; // hand the style back
    } // end of titleStyle

    // Writes text into a cell. A missing value becomes an empty cell.
    private void text(Row row, int column, String value) { // which row and column, and the text
        row.createCell(column).setCellValue(value == null ? "" : value); // create the cell and fill it
    } // end of text

    // Writes a number into a cell.
    private void number(Row row, int column, double value) { // which row and column, and the number
        row.createCell(column).setCellValue(value); // create the cell and fill it
    } // end of number

    // Writes the three lines at the top of a sheet (title, filters, time) and returns the next free row number.
    private int writeTitleBlock(Sheet sheet, String title, String filters, LocalDateTime generatedAt, XSSFCellStyle style) {
        Row titleRow = sheet.createRow(0); // the first row
        Cell titleCell = titleRow.createCell(0); // its first cell
        titleCell.setCellValue(title); // the report title
        titleCell.setCellStyle(style); // big bold letters
        text(sheet.createRow(1), 0, "Filters: " + filters); // the second row: which filters were used
        text(sheet.createRow(2), 0, "Generated: " + generatedAt.format(STAMP)); // the third row: when it was produced
        return 4; // leave row 3 blank and start the table on row 4
    } // end of writeTitleBlock

    // Writes one block of "label, count" lines under a heading and returns the next free row number.
    private int writeCounts(Sheet sheet, int startRow, String heading, Map<String, Long> counts, XSSFCellStyle header) {
        int rowNumber = startRow; // the row we are writing to
        Row headingRow = sheet.createRow(rowNumber++); // the heading row
        Cell label = headingRow.createCell(0); // its first cell
        label.setCellValue(heading); // the block's heading
        label.setCellStyle(header); // navy with white letters
        Cell countHeader = headingRow.createCell(1); // its second cell
        countHeader.setCellValue("Count"); // the count column's heading
        countHeader.setCellStyle(header); // navy with white letters
        for (Map.Entry<String, Long> entry : counts.entrySet()) { // one line per label
            Row line = sheet.createRow(rowNumber++); // a new row
            text(line, 0, entry.getKey()); // the label, for example Female
            number(line, 1, entry.getValue()); // its count
        } // end of the loop
        return rowNumber; // the next free row
    } // end of writeCounts

    // ----- The beneficiary report file -----

    // Builds the Excel file for the beneficiary report: one sheet with the list, one with the summary.
    public byte[] beneficiaryReport(BeneficiaryReportResponse report, String filterText) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) { // both are closed automatically
            XSSFCellStyle header = headerStyle(workbook); // the header look
            XSSFCellStyle title = titleStyle(workbook); // the title look

            Sheet sheet = workbook.createSheet("Beneficiaries"); // the first tab
            int next = writeTitleBlock(sheet, "Affecto Foundation: Beneficiary report", filterText, report.generatedAt(), title); // the top lines

            String[] names = report.includesContacts() // choose the column headings
                    ? new String[] {"Number", "Full name", "Gender", "Date of birth", "Age", "Location", "Status", "Registered on", "Phone", "Email"} // with contacts
                    : new String[] {"Number", "Full name", "Gender", "Date of birth", "Age", "Location", "Status", "Registered on"}; // without contacts (management)

            int headerRowNumber = next; // remember where the header row is
            Row headerRow = sheet.createRow(next++); // create the header row
            for (int i = 0; i < names.length; i++) { // one cell per column
                Cell cell = headerRow.createCell(i); // the cell
                cell.setCellValue(names[i]); // the column heading
                cell.setCellStyle(header); // navy with white letters
                sheet.setColumnWidth(i, (i == 1 || i == 9 ? 30 : 18) * 256); // wider for names and emails (the unit is 1/256 of a character)
            } // end of the header loop

            for (BeneficiaryReportRow r : report.rows()) { // one row per beneficiary
                Row row = sheet.createRow(next++); // a new row
                int c = 0; // the column we are writing to
                text(row, c++, r.beneficiaryNumber()); // number
                text(row, c++, r.fullName()); // full name
                text(row, c++, r.gender()); // gender
                text(row, c++, r.dateOfBirth() == null ? "" : r.dateOfBirth().format(DAY)); // date of birth
                number(row, c++, r.age()); // age
                text(row, c++, r.location()); // location
                text(row, c++, r.status()); // status
                text(row, c++, r.registeredOn() == null ? "" : r.registeredOn().format(DAY)); // registered on
                if (report.includesContacts()) { // contact columns exist only for roles that may see them
                    text(row, c++, r.phone()); // phone
                    text(row, c, r.email()); // email
                } // end of the contacts check
            } // end of the row loop

            if (!report.rows().isEmpty()) { // there is at least one data row
                sheet.setAutoFilter(new CellRangeAddress(headerRowNumber, next - 1, 0, names.length - 1)); // add filter arrows to the header
            } // end of the filter check
            sheet.createFreezePane(0, headerRowNumber + 1); // keep the header visible while scrolling

            Sheet summary = workbook.createSheet("Summary"); // the second tab
            int s = writeTitleBlock(summary, "Affecto Foundation: Beneficiary summary", filterText, report.generatedAt(), title); // the top lines
            Row totalRow = summary.createRow(s++); // the total line
            text(totalRow, 0, "Total beneficiaries"); // its label
            number(totalRow, 1, report.total()); // its value
            s++; // a blank row
            s = writeCounts(summary, s, "By gender", report.byGender(), header); // the gender counts
            s++; // a blank row
            writeCounts(summary, s, "By age band (years)", report.byAgeBand(), header); // the age-band counts
            summary.setColumnWidth(0, 28 * 256); // the label column's width
            summary.setColumnWidth(1, 14 * 256); // the count column's width

            workbook.write(out); // write the whole file into memory
            return out.toByteArray(); // hand the bytes back
        } catch (IOException e) { // writing failed
            throw new IllegalStateException("Could not build the Excel file", e); // report it as a server error
        } // end of try/catch
    } // end of beneficiaryReport

    // ----- The participation report file -----

    // Builds the Excel file for the participation report: one sheet with a row per programme plus a totals row.
    public byte[] participationReport(ParticipationReportResponse report, String filterText) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) { // both are closed automatically
            XSSFCellStyle header = headerStyle(workbook); // the header look
            XSSFCellStyle title = titleStyle(workbook); // the title look

            Sheet sheet = workbook.createSheet("Participation"); // the only tab
            int next = writeTitleBlock(sheet, "Affecto Foundation: Programme participation", filterText, report.generatedAt(), title); // the top lines

            String[] names = {"Programme", "Status", "Active", "Completed", "Withdrawn", "Total", "Completion rate (%)"}; // the column headings
            int headerRowNumber = next; // remember where the header row is
            Row headerRow = sheet.createRow(next++); // create the header row
            for (int i = 0; i < names.length; i++) { // one cell per column
                Cell cell = headerRow.createCell(i); // the cell
                cell.setCellValue(names[i]); // the column heading
                cell.setCellStyle(header); // navy with white letters
                sheet.setColumnWidth(i, (i == 0 ? 34 : 18) * 256); // a wide first column for programme names
            } // end of the header loop

            for (ParticipationReportRow r : report.rows()) { // one row per programme
                Row row = sheet.createRow(next++); // a new row
                text(row, 0, r.programmeName()); // programme name
                text(row, 1, r.programmeStatus()); // programme status
                number(row, 2, r.active()); // active count
                number(row, 3, r.completed()); // completed count
                number(row, 4, r.withdrawn()); // withdrawn count
                number(row, 5, r.total()); // total count
                if (r.completionRate() == null) text(row, 6, "n/a"); // nobody finished yet
                else number(row, 6, r.completionRate()); // the completion rate
            } // end of the row loop

            Row totals = sheet.createRow(next); // the totals row, directly under the data
            text(totals, 0, "All programmes"); // its label
            number(totals, 2, report.totalActive()); // total active
            number(totals, 3, report.totalCompleted()); // total completed
            number(totals, 4, report.totalWithdrawn()); // total withdrawn
            number(totals, 5, report.total()); // grand total
            if (report.overallCompletionRate() == null) text(totals, 6, "n/a"); // nobody finished yet
            else number(totals, 6, report.overallCompletionRate()); // the overall completion rate

            sheet.createFreezePane(0, headerRowNumber + 1); // keep the header visible while scrolling

            workbook.write(out); // write the whole file into memory
            return out.toByteArray(); // hand the bytes back
        } catch (IOException e) { // writing failed
            throw new IllegalStateException("Could not build the Excel file", e); // report it as a server error
        } // end of try/catch
    } // end of participationReport
} // end of the ExcelExportService class