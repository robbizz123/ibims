package com.affecto.ibims.service; // the folder (package) this class lives in

import com.affecto.ibims.config.ApiException; // our own error with a status and message
import com.affecto.ibims.dto.BeneficiaryReportResponse; // the whole beneficiary report
import com.affecto.ibims.dto.BeneficiaryReportRow; // one line of the beneficiary report
import com.affecto.ibims.dto.ParticipationReportResponse; // the whole participation report
import com.affecto.ibims.dto.ParticipationReportRow; // one line of the participation report
import com.affecto.ibims.entity.Beneficiary; // a beneficiary row
import com.affecto.ibims.entity.Enrolment; // an enrolment row
import com.affecto.ibims.entity.Programme; // a programme row
import com.affecto.ibims.enums.EnrolmentStatus; // ACTIVE, COMPLETED or WITHDRAWN
import com.affecto.ibims.enums.RecordStatus; // beneficiary ACTIVE or DEACTIVATED
import com.affecto.ibims.repository.BeneficiaryRepository; // the beneficiaries table
import com.affecto.ibims.repository.EnrolmentRepository; // the enrolments table
import com.affecto.ibims.repository.ProgrammeRepository; // the programmes table
import jakarta.persistence.criteria.Predicate; // one condition of a database search
import jakarta.persistence.criteria.Root; // the table a search starts from
import jakarta.persistence.criteria.Subquery; // a small search inside a bigger search
import org.springframework.data.domain.Sort; // says how to order the results
import org.springframework.data.jpa.domain.Specification; // a recipe for the WHERE part of a search
import org.springframework.stereotype.Service; // marks this class as a service
import org.springframework.transaction.annotation.Transactional; // read-only database session

import java.time.LocalDate; // a date without a time of day
import java.time.LocalDateTime; // a date with a time of day
import java.time.Period; // the gap between two dates (used for ages)
import java.util.ArrayList; // a list we can add to
import java.util.HashMap; // a map for the counts
import java.util.LinkedHashMap; // a map that keeps the order items were added
import java.util.List; // an ordered list of items
import java.util.Map; // pairs of name -> value

// The BUSINESS RULES for reports: it gathers the data, applies the filters and works out the totals.
// The controller decides WHO may ask; this class decides WHAT each role is allowed to see.
@Service // tells Spring to create one of these and hand it to whoever needs it
public class ReportService { // the service layer of the Reporting module

    private static final List<String> GENDERS = List.of("Female", "Male", "Other"); // every gender, so a zero still shows in the summary
    private static final List<String> AGE_BANDS = List.of("13-17", "18+"); // every age band, in order

    private final BeneficiaryRepository beneficiaryRepository; // reads beneficiaries
    private final ProgrammeRepository programmeRepository; // reads programmes
    private final EnrolmentRepository enrolmentRepository; // reads enrolments

    // Spring supplies the three helpers (constructor injection).
    public ReportService(BeneficiaryRepository beneficiaryRepository,
                         ProgrammeRepository programmeRepository,
                         EnrolmentRepository enrolmentRepository) {
        this.beneficiaryRepository = beneficiaryRepository; // keep the beneficiaries helper
        this.programmeRepository = programmeRepository; // keep the programmes helper
        this.enrolmentRepository = enrolmentRepository; // keep the enrolments helper
    } // end of the constructor

    // Chooses the age band for an age in years.
    private static String ageBand(int age) { // age = whole years

        if (age <= 17) return "13-17"; // 13 to 17
        return "18+"; // 18 and over
    } // end of ageBand

    // In a LIKE search, % and _ are wildcards. A backslash in front makes them ordinary characters.
    private static String escapeLike(String text) { // text = what the person typed
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_"); // escape the three special characters
    } // end of escapeLike

    // A date range must run forwards: the end date cannot be before the start date.
    private static void checkDates(LocalDate from, LocalDate to) { // either may be null (no limit)
        if (from != null && to != null && to.isBefore(from)) { // both given, end before start?
            throw ApiException.invalidField("to", "The end date cannot be before the start date"); // 400 under the end date box
        } // end of the check
    } // end of checkDates

    // Works out a completion rate: completed / (completed + withdrawn) as a percentage with one decimal.
    // Returns null when nobody has finished yet, because a rate would mean nothing.
    private static Double completionRate(long completed, long withdrawn) { // the two counts
        long finished = completed + withdrawn; // everyone whose enrolment has ended
        if (finished == 0) return null; // nobody finished: no rate
        return Math.round(completed * 1000.0 / finished) / 10.0; // for example 2 of 3 gives 66.7
    } // end of completionRate

    // The programme's name for the filter text, or a fallback if it no longer exists.
    private String programmeName(Long programmeId) { // programmeId = the filter chosen
        return programmeRepository.findById(programmeId) // look it up
                .map(Programme::getName) // take its name
                .orElse("unknown programme (" + programmeId + ")"); // fallback text
    } // end of programmeName

    // ===================== Beneficiary report =====================

    // Lists beneficiaries that match the filters, with summary counts. fullAccess = may this role see contacts?
    @Transactional(readOnly = true) // we only read here
    public BeneficiaryReportResponse beneficiaryReport(Long programmeId, RecordStatus status, String location,
                                                       LocalDate from, LocalDate to, boolean fullAccess) {
        checkDates(from, to); // refuse a backwards date range
        String place = (location == null || location.isBlank()) ? null : location.trim().toLowerCase(); // the location words, or null

        Specification<Beneficiary> spec = (root, query, cb) -> { // the recipe for the WHERE part of the search
            List<Predicate> conditions = new ArrayList<>(); // every condition is collected here

            if (status != null) { // a status filter was chosen
                conditions.add(cb.equal(root.get("status"), status)); // only records with that status
            } // end of the status filter

            if (place != null) { // a location filter was typed
                conditions.add(cb.like(cb.lower(root.<String>get("location")), "%" + escapeLike(place) + "%", '\\')); // the location contains the words
            } // end of the location filter

            if (from != null) { // a start date was given
                conditions.add(cb.greaterThanOrEqualTo(root.<LocalDateTime>get("createdAt"), from.atStartOfDay())); // registered on or after that day
            } // end of the start date filter

            if (to != null) { // an end date was given
                conditions.add(cb.lessThan(root.<LocalDateTime>get("createdAt"), to.plusDays(1).atStartOfDay())); // registered before the day AFTER the end date
            } // end of the end date filter

            if (programmeId != null) { // a programme filter was chosen
                Subquery<Long> enrolled = query.subquery(Long.class); // a small inner search
                Root<Enrolment> enrolment = enrolled.from(Enrolment.class); // it looks at the enrolments table
                enrolled.select(enrolment.<Long>get("enrolmentId")) // we only need to know whether a row exists
                        .where(cb.equal(enrolment.get("beneficiary"), root), // the enrolment belongs to THIS beneficiary
                                cb.equal(enrolment.get("programme").get("programmeId"), programmeId)); // and to the chosen programme
                conditions.add(cb.exists(enrolled)); // keep only beneficiaries for whom such an enrolment exists
            } // end of the programme filter

            return cb.and(conditions.toArray(new Predicate[0])); // ALL conditions must hold; no conditions means everything matches
        }; // end of the recipe

        List<Beneficiary> found = beneficiaryRepository.findAll(spec, Sort.by("lastName", "firstName")); // run the search, sorted by name

        Map<String, Long> byGender = new LinkedHashMap<>(); // gender -> count
        GENDERS.forEach(g -> byGender.put(g, 0L)); // start every gender at zero so it always shows
        Map<String, Long> byAgeBand = new LinkedHashMap<>(); // age band -> count
        AGE_BANDS.forEach(b -> byAgeBand.put(b, 0L)); // start every band at zero so it always shows

        List<BeneficiaryReportRow> rows = new ArrayList<>(); // the report lines
        LocalDate today = LocalDate.now(); // today, used to work out ages
        for (Beneficiary b : found) { // go through every match
            int age = Period.between(b.getDateOfBirth(), today).getYears(); // the age in whole years
            byGender.merge(b.getGender(), 1L, Long::sum); // add one to this gender's count
            byAgeBand.merge(ageBand(age), 1L, Long::sum); // add one to this age band's count
            rows.add(new BeneficiaryReportRow( // build the line
                    b.getBeneficiaryNumber(), // the number
                    b.getFirstName() + " " + b.getLastName(), // the full name
                    b.getGender(), // the gender
                    b.getDateOfBirth(), // the date of birth
                    age, // the age
                    b.getLocation(), // the location
                    b.getStatus().name(), // the status as text
                    b.getCreatedAt(), // when it was registered
                    fullAccess ? b.getPhone() : null, // the phone only for roles that may see contacts
                    fullAccess ? b.getEmail() : null)); // the email only for roles that may see contacts
        } // end of the loop

        return new BeneficiaryReportResponse(rows, rows.size(), byGender, byAgeBand, fullAccess, LocalDateTime.now()); // the finished report
    } // end of beneficiaryReport

    // Describes the filters in words, for the top of the Excel file.
    public String describeBeneficiaryFilters(Long programmeId, RecordStatus status, String location,
                                             LocalDate from, LocalDate to) {
        List<String> parts = new ArrayList<>(); // the pieces of the description
        if (programmeId != null) parts.add("Programme: " + programmeName(programmeId)); // the programme
        if (status != null) parts.add("Status: " + status.name()); // the status
        if (location != null && !location.isBlank()) parts.add("Location contains: " + location.trim()); // the location words
        if (from != null) parts.add("Registered from " + from); // the start date
        if (to != null) parts.add("Registered to " + to); // the end date
        return parts.isEmpty() ? "None (all beneficiaries)" : String.join("; ", parts); // join the pieces, or say there are no filters
    } // end of describeBeneficiaryFilters

    // ===================== Participation report =====================

    // Counts enrolments by status for each programme (or one programme), optionally within an enrolment-date range.
    @Transactional(readOnly = true) // we only read here
    public ParticipationReportResponse participationReport(Long programmeId, LocalDate from, LocalDate to) {
        checkDates(from, to); // refuse a backwards date range

        List<Programme> programmes; // the programmes to show, one row each
        if (programmeId != null) { // one programme was chosen
            Programme chosen = programmeRepository.findById(programmeId) // look it up
                    .orElseThrow(() -> ApiException.notFound("Programme not found")); // 404 if it does not exist
            programmes = List.of(chosen); // only that programme
        } else { // no programme chosen
            programmes = programmeRepository.findAllByOrderByNameAsc(); // every programme, A to Z
        } // end of the choice

        Specification<Enrolment> spec = (root, query, cb) -> { // the recipe for the enrolments to count
            List<Predicate> conditions = new ArrayList<>(); // every condition is collected here
            if (programmeId != null) { // one programme only
                conditions.add(cb.equal(root.get("programme").get("programmeId"), programmeId)); // enrolments of that programme
            } // end of the programme filter
            if (from != null) { // a start date was given
                conditions.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("enrolmentDate"), from)); // enrolled on or after that day
            } // end of the start date filter
            if (to != null) { // an end date was given
                conditions.add(cb.lessThanOrEqualTo(root.<LocalDate>get("enrolmentDate"), to)); // enrolled on or before that day
            } // end of the end date filter
            return cb.and(conditions.toArray(new Predicate[0])); // ALL conditions must hold
        }; // end of the recipe

        Map<Long, long[]> counts = new HashMap<>(); // programmeId -> [active, completed, withdrawn]
        for (Enrolment e : enrolmentRepository.findAll(spec)) { // go through every matching enrolment
            long[] c = counts.computeIfAbsent(e.getProgramme().getProgrammeId(), key -> new long[3]); // this programme's counters
            if (e.getStatus() == EnrolmentStatus.ACTIVE) c[0]++; // one more active
            else if (e.getStatus() == EnrolmentStatus.COMPLETED) c[1]++; // one more completed
            else c[2]++; // one more withdrawn
        } // end of the loop

        List<ParticipationReportRow> rows = new ArrayList<>(); // the report lines
        long totalActive = 0; // running total of active
        long totalCompleted = 0; // running total of completed
        long totalWithdrawn = 0; // running total of withdrawn
        for (Programme p : programmes) { // one row per programme
            long[] c = counts.getOrDefault(p.getProgrammeId(), new long[3]); // zeros if nobody is enrolled
            long total = c[0] + c[1] + c[2]; // everyone enrolled in this programme
            rows.add(new ParticipationReportRow( // build the line
                    p.getProgrammeId(), // the programme's id
                    p.getName(), // the programme's name
                    p.getStatus().name(), // ACTIVE or CLOSED
                    c[0], c[1], c[2], total, // the counts
                    completionRate(c[1], c[2]))); // the completion rate
            totalActive += c[0]; // add to the running totals
            totalCompleted += c[1];
            totalWithdrawn += c[2];
        } // end of the loop

        return new ParticipationReportResponse(rows, totalActive, totalCompleted, totalWithdrawn,
                totalActive + totalCompleted + totalWithdrawn,
                completionRate(totalCompleted, totalWithdrawn), LocalDateTime.now()); // the finished report
    } // end of participationReport

    // Describes the filters in words, for the top of the Excel file.
    public String describeParticipationFilters(Long programmeId, LocalDate from, LocalDate to) {
        List<String> parts = new ArrayList<>(); // the pieces of the description
        if (programmeId != null) parts.add("Programme: " + programmeName(programmeId)); // the programme
        if (from != null) parts.add("Enrolled from " + from); // the start date
        if (to != null) parts.add("Enrolled to " + to); // the end date
        return parts.isEmpty() ? "None (all programmes, all dates)" : String.join("; ", parts); // join the pieces, or say there are no filters
    } // end of describeParticipationFilters
} // end of the ReportService class