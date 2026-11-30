package com.affecto.ibims.service; // the folder (package) this class lives in

import com.affecto.ibims.dto.BeneficiaryDetailResponse; // the answer for "open one record"
import com.affecto.ibims.dto.BeneficiaryRequest; // the data from the registration form
import com.affecto.ibims.dto.BeneficiaryResponse; // one beneficiary as sent to the screen
import com.affecto.ibims.dto.PageResponse; // one page of results plus the totals
import com.affecto.ibims.dto.SupportHistoryItem; // one line of a beneficiary's programme history
import com.affecto.ibims.entity.Beneficiary; // a beneficiary row
import com.affecto.ibims.entity.Enrolment; // an enrolment row (used by the programme filter)
import com.affecto.ibims.entity.User; // a user row
import com.affecto.ibims.enums.RecordStatus; // beneficiary ACTIVE or DEACTIVATED
import com.affecto.ibims.repository.BeneficiaryRepository; // the beneficiaries table
import com.affecto.ibims.repository.EnrolmentRepository; // the enrolments table
import com.affecto.ibims.repository.UserRepository; // the users table
import jakarta.persistence.criteria.Predicate; // one condition of a database search
import jakarta.persistence.criteria.Root; // the table a search starts from
import jakarta.persistence.criteria.Subquery; // a small search inside a bigger search
import org.springframework.data.domain.Page; // one page of database results
import org.springframework.data.domain.PageRequest; // says which page and how big
import org.springframework.data.domain.Pageable; // the "which page" instruction
import org.springframework.data.domain.Sort; // says how to order the results
import org.springframework.data.jpa.domain.Specification; // a recipe for the WHERE part of a search
import org.springframework.stereotype.Service; // marks this class as a service
import org.springframework.transaction.annotation.Transactional; // all steps succeed together or not at all

import java.time.Year; // the current year, used in beneficiary numbers
import java.util.ArrayList; // a list we can add to
import java.util.List; // an ordered list of items
import java.util.Optional; // "a value that may be missing"

// The BUSINESS RULES for beneficiaries: duplicate check, numbering, saving, searching and opening records.
@Service // tells Spring to create one of these and hand it to whoever needs it
public class BeneficiaryService { // the service layer of the beneficiary modules

    private final BeneficiaryRepository beneficiaryRepository; // reads and writes beneficiaries
    private final EnrolmentRepository enrolmentRepository; // reads enrolments for the history
    private final UserRepository userRepository; // reads users (for "registered by")
    private final AuditService auditService; // writes the audit log

    // Spring supplies the four helpers (constructor injection).
    public BeneficiaryService(BeneficiaryRepository beneficiaryRepository,
                              EnrolmentRepository enrolmentRepository,
                              UserRepository userRepository,
                              AuditService auditService) {
        this.beneficiaryRepository = beneficiaryRepository; // keep the beneficiaries helper
        this.enrolmentRepository = enrolmentRepository; // keep the enrolments helper
        this.userRepository = userRepository; // keep the users helper
        this.auditService = auditService; // keep the audit helper
    } // end of the constructor

    // ======================= Standard forms (normalising) =======================

    // Writes every Kenyan phone number in ONE standard form (+2547XXXXXXXX).
    public static String normalisePhone(String raw) { // raw = the number as typed
        String phone = raw.replaceAll("\\s+", ""); // remove any spaces
        if (phone.startsWith("+254")) return phone; // already in the standard form
        if (phone.startsWith("254")) return "+" + phone; // just add the plus
        if (phone.startsWith("0")) return "+254" + phone.substring(1); // 07... becomes +2547...
        return phone; // anything else is returned unchanged
    } // end of normalisePhone

    // Removes spaces at the ends and squeezes double spaces inside a name.
    public static String normaliseName(String raw) { // raw = the name as typed
        return raw.trim().replaceAll("\\s+", " "); // "Mary  Anne " becomes "Mary Anne"
    } // end of normaliseName

    // Email is optional: an empty email becomes null; otherwise it is trimmed and made lower case.
    public static String normaliseEmail(String raw) { // raw = the email as typed (may be null)
        if (raw == null || raw.isBlank()) return null; // no email given
        return raw.trim().toLowerCase(); // "Parent@Example.com" becomes "parent@example.com"
    } // end of normaliseEmail

    // ============================ Registration ============================

    // THE DUPLICATE RULE: a registration is a duplicate only when the first name, last name,
    // phone number AND email ALL match an existing record. The list is empty when there is none.
    public List<Beneficiary> findDuplicates(BeneficiaryRequest request) { // request = the registration form data
        String firstName = normaliseName(request.getFirstName()); // the first name in standard form
        String lastName = normaliseName(request.getLastName()); // the last name in standard form
        String phone = normalisePhone(request.getPhone()); // the phone in standard form
        String email = normaliseEmail(request.getEmail()); // the email in standard form (or null)

        if (email == null) { // the new beneficiary has no email
            return beneficiaryRepository // search only records that also have no email
                    .findByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndPhoneAndEmailIsNull(
                            firstName, lastName, phone); // names and phone must match
        } // end of the no-email case
        return beneficiaryRepository // search records with the same email
                .findByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndPhoneAndEmail(
                        firstName, lastName, phone, email); // names, phone and email must match
    } // end of findDuplicates

    // Saves a new beneficiary, gives it its number, and writes the audit log entry.
    @Transactional // all steps succeed together or none is kept
    public Beneficiary register(BeneficiaryRequest request, String actorEmail) { // actorEmail = who is registering
        User actor = userRepository.findByEmail(actorEmail).orElseThrow(); // the signed-in person

        Beneficiary beneficiary = new Beneficiary(); // a new, empty beneficiary
        beneficiary.setFirstName(normaliseName(request.getFirstName())); // copy the first name
        beneficiary.setLastName(normaliseName(request.getLastName())); // copy the last name
        beneficiary.setDateOfBirth(request.getDateOfBirth()); // copy the date of birth
        beneficiary.setGender(request.getGender()); // copy the gender
        beneficiary.setPhone(normalisePhone(request.getPhone())); // copy the phone in standard form
        beneficiary.setEmail(normaliseEmail(request.getEmail())); // copy the email (or null)
        beneficiary.setLocation(request.getLocation().trim()); // copy the location
        beneficiary.setRegisteredBy(actor); // remember who registered this person

        Beneficiary saved = beneficiaryRepository.save(beneficiary); // first save: the database gives it an id

        saved.setBeneficiaryNumber( // build the number from the year and the id
                String.format("AFF-%d-%06d", Year.now().getValue(), saved.getBeneficiaryId())); // for example AFF-2026-000001
        saved = beneficiaryRepository.save(saved); // second save: store the number

        auditService.log(actorEmail, "REGISTER_BENEFICIARY", "Beneficiary", saved.getBeneficiaryId()); // record who did it
        return saved; // hand the saved record back
    } // end of register

    // ============================== Search ==============================

    // In a LIKE search, % and _ are wildcards. A backslash in front makes them ordinary characters.
    private static String escapeLike(String text) { // text = what the person typed
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_"); // escape the three special characters
    } // end of escapeLike

    // Finds beneficiaries. q = typed words (may be empty), status = the record status filter (may be null),
    // programmeId = only people enrolled in this programme (may be null). fullAccess says which fields to send.
    @Transactional(readOnly = true) // we only read here, which is a little faster
    public PageResponse<BeneficiaryResponse> search(String q, RecordStatus status, Long programmeId,
                                                    int page, int size, boolean fullAccess) {

        List<String> terms = (q == null || q.isBlank()) // cut the typed text into words
                ? List.of() // nothing typed: no words
                : List.of(q.trim().toLowerCase().split("\\s+")); // "Wanjiku  Kibera" becomes ["wanjiku", "kibera"]

        Specification<Beneficiary> spec = (root, query, cb) -> { // the recipe for the WHERE part of the search
            List<Predicate> conditions = new ArrayList<>(); // every condition is collected here

            for (String term : terms) { // one condition per typed word
                String pattern = "%" + escapeLike(term) + "%"; // % means "anything before or after"
                conditions.add(cb.or( // the word may appear in ANY of these four fields
                        cb.like(cb.lower(root.<String>get("firstName")), pattern, '\\'), // first name
                        cb.like(cb.lower(root.<String>get("lastName")), pattern, '\\'), // last name
                        cb.like(cb.lower(root.<String>get("beneficiaryNumber")), pattern, '\\'), // beneficiary number
                        cb.like(cb.lower(root.<String>get("location")), pattern, '\\'))); // location
            } // end of the word loop

            if (status != null) { // a status filter was chosen
                conditions.add(cb.equal(root.get("status"), status)); // only records with that status
            } // end of the status filter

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

        int safePage = Math.max(page, 0); // the page number cannot be below 0
        int safeSize = Math.min(Math.max(size, 1), 100); // the page size stays between 1 and 100
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("lastName", "firstName")); // sorted by last name, then first name

        Page<Beneficiary> result = beneficiaryRepository.findAll(spec, pageable); // run the search

        List<BeneficiaryResponse> items = result.getContent().stream() // go through this page's records
                .map(b -> fullAccess ? BeneficiaryResponse.from(b) : BeneficiaryResponse.restricted(b)) // the version this role may see
                .toList(); // collect them into a list

        return new PageResponse<>(items, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages()); // the page plus its totals
    } // end of search

    // Opens one beneficiary's full record, including their support history.
    @Transactional(readOnly = true) // read only; the session stays open while lazy links are read
    public Optional<BeneficiaryDetailResponse> getDetail(Long id, boolean fullAccess) { // id = the beneficiary's id
        return beneficiaryRepository.findById(id).map(b -> { // find the record, then build the answer from it
            List<SupportHistoryItem> history = enrolmentRepository
                    .findByBeneficiary_BeneficiaryIdOrderByEnrolmentDateDesc(id) // every enrolment, newest first
                    .stream() // go through them one by one
                    .map(e -> new SupportHistoryItem( // turn each enrolment into a history line
                            e.getEnrolmentId(), // the enrolment's id
                            e.getProgramme().getProgrammeId(), // the programme's id
                            e.getProgramme().getName(), // the programme's name
                            e.getEnrolmentDate(), // the day they joined
                            e.getStatus().name(), // ACTIVE, COMPLETED or WITHDRAWN as text
                            e.getStatusDate())) // the day the status began
                    .toList(); // collect the lines into a list

            return new BeneficiaryDetailResponse( // build the answer
                    fullAccess ? BeneficiaryResponse.from(b) : BeneficiaryResponse.restricted(b), // every field, or the management version
                    fullAccess ? b.getRegisteredBy().getFullName() : null, // the staff name goes only to roles that may see it
                    !fullAccess, // tells the screen to leave out the contact and staff rows
                    history); // the support history
        }); // end of map
    } // end of getDetail
} // end of the BeneficiaryService class