package com.affecto.ibims.service; // the folder (package) this class lives in

import com.affecto.ibims.config.ApiException; // our own error with a status and message
import com.affecto.ibims.dto.ParticipantResponse; // one participant line
import com.affecto.ibims.dto.ProgrammeDetailResponse; // programme plus participants
import com.affecto.ibims.dto.ProgrammeRequest; // the data from the programme form
import com.affecto.ibims.dto.ProgrammeResponse; // programme plus totals
import com.affecto.ibims.entity.Enrolment; // an enrolment row
import com.affecto.ibims.entity.Programme; // a programme row
import com.affecto.ibims.enums.EnrolmentStatus; // ACTIVE, COMPLETED or WITHDRAWN
import com.affecto.ibims.enums.ProgrammeStatus; // ACTIVE or CLOSED
import com.affecto.ibims.repository.EnrolmentRepository; // the enrolments table
import com.affecto.ibims.repository.ProgrammeRepository; // the programmes table
import org.springframework.stereotype.Service; // marks this class as a service
import org.springframework.transaction.annotation.Transactional; // all steps succeed together or not at all

import java.util.HashMap; // a map for the totals
import java.util.List; // an ordered list of items
import java.util.Map; // pairs of name -> value

// The BUSINESS RULES for programmes: creating, updating, listing and opening them.
@Service // tells Spring to create one of these and hand it to whoever needs it
public class ProgrammeService { // the service layer of the Programme Tracking module

    private final ProgrammeRepository programmeRepository; // reads and writes programmes
    private final EnrolmentRepository enrolmentRepository; // reads enrolments for the totals
    private final AuditService auditService; // writes the audit log

    // Spring supplies the three helpers (constructor injection).
    public ProgrammeService(ProgrammeRepository programmeRepository,
                            EnrolmentRepository enrolmentRepository,
                            AuditService auditService) {
        this.programmeRepository = programmeRepository; // keep the programmes helper
        this.enrolmentRepository = enrolmentRepository; // keep the enrolments helper
        this.auditService = auditService; // keep the audit helper
    } // end of the constructor

    // Lists programmes (optionally only one status), each with its three totals.
    @Transactional(readOnly = true) // we only read here, which is a little faster
    public List<ProgrammeResponse> list(ProgrammeStatus status) { // status may be null = all
        List<Programme> programmes = (status == null) // choose which search to run
                ? programmeRepository.findAllByOrderByNameAsc() // every programme
                : programmeRepository.findByStatusOrderByNameAsc(status); // only that status

        Map<Long, long[]> totals = new HashMap<>(); // programmeId -> [active, completed, withdrawn]
        for (Object[] row : enrolmentRepository.countsByProgrammeAndStatus()) { // one row per programme and status
            long[] t = totals.computeIfAbsent((Long) row[0], key -> new long[3]); // the totals of this programme
            EnrolmentStatus s = (EnrolmentStatus) row[1]; // which status this row counts
            long count = (Long) row[2]; // how many enrolments have it
            if (s == EnrolmentStatus.ACTIVE) t[0] = count; // active total
            else if (s == EnrolmentStatus.COMPLETED) t[1] = count; // completed total
            else t[2] = count; // withdrawn total
        } // end of the loop

        return programmes.stream().map(p -> { // turn each programme into a response
            long[] t = totals.getOrDefault(p.getProgrammeId(), new long[3]); // zeros if nobody is enrolled
            return ProgrammeResponse.from(p, t[0], t[1], t[2]); // programme plus totals
        }).toList(); // collect the responses into a list
    } // end of list

    // Opens one programme with its totals and every participant.
    @Transactional(readOnly = true) // read only, and the session stays open while we read lazy links
    public ProgrammeDetailResponse detail(Long id) { // id = the programme's id
        Programme programme = programmeRepository.findById(id) // look it up
                .orElseThrow(() -> ApiException.notFound("Programme not found")); // 404 if it does not exist
        List<Enrolment> enrolments = enrolmentRepository
                .findByProgramme_ProgrammeIdOrderByEnrolmentDateDesc(id); // everyone enrolled, newest first
        long active = enrolments.stream().filter(e -> e.getStatus() == EnrolmentStatus.ACTIVE).count(); // count active
        long completed = enrolments.stream().filter(e -> e.getStatus() == EnrolmentStatus.COMPLETED).count(); // count completed
        long withdrawn = enrolments.stream().filter(e -> e.getStatus() == EnrolmentStatus.WITHDRAWN).count(); // count withdrawn
        List<ParticipantResponse> participants = enrolments.stream().map(ParticipantResponse::from).toList(); // one line each
        return new ProgrammeDetailResponse(ProgrammeResponse.from(programme, active, completed, withdrawn), participants); // the answer
    } // end of detail

    // Creates a programme.
    @Transactional // all steps succeed together or none is kept
    public ProgrammeResponse create(ProgrammeRequest request, String actorEmail) { // actorEmail = who is creating it
        String name = request.getName().trim().replaceAll("\\s+", " "); // tidy the name: trim and squeeze spaces
        if (programmeRepository.existsByNameIgnoreCase(name)) { // is the name already used?
            throw ApiException.conflict("A programme with this name already exists"); // 409
        } // end of the name check
        checkDates(request); // the end date must not be before the start date

        Programme programme = new Programme(); // a new, empty programme
        programme.setName(name); // set the tidy name
        applyDetails(programme, request); // copy the other details
        Programme saved = programmeRepository.save(programme); // save it and get its id

        auditService.log(actorEmail, "CREATE_PROGRAMME", "Programme", saved.getProgrammeId()); // record who did it
        return toResponse(saved); // answer with the new programme and its totals
    } // end of create

    // Updates a programme (including closing it by setting its status to CLOSED).
    @Transactional // all steps succeed together or none is kept
    public ProgrammeResponse update(Long id, ProgrammeRequest request, String actorEmail) { // id = which programme
        Programme programme = programmeRepository.findById(id) // look it up
                .orElseThrow(() -> ApiException.notFound("Programme not found")); // 404 if it does not exist
        String name = request.getName().trim().replaceAll("\\s+", " "); // tidy the name
        if (programmeRepository.existsByNameIgnoreCaseAndProgrammeIdNot(name, id)) { // used by ANOTHER programme?
            throw ApiException.conflict("A programme with this name already exists"); // 409
        } // end of the name check
        checkDates(request); // the end date must not be before the start date

        programme.setName(name); // set the tidy name
        applyDetails(programme, request); // copy the other details
        Programme saved = programmeRepository.save(programme); // save the changes

        auditService.log(actorEmail, "UPDATE_PROGRAMME", "Programme", saved.getProgrammeId()); // record who did it
        return toResponse(saved); // answer with the updated programme and its totals
    } // end of update

    // The end date, when given, must not be before the start date.
    private void checkDates(ProgrammeRequest request) { // request holds both dates
        if (request.getEndDate() != null && request.getEndDate().isBefore(request.getStartDate())) { // end earlier than start?
            throw ApiException.invalidField("endDate", "End date cannot be before the start date"); // 400 under the end date box
        } // end of the check
    } // end of checkDates

    // Copies the description, dates and status from the form data into the programme.
    private void applyDetails(Programme programme, ProgrammeRequest request) { // shared by create and update
        String description = request.getDescription(); // what the person typed
        programme.setDescription(description == null || description.isBlank() ? null : description.trim()); // empty text becomes "no description"
        programme.setStartDate(request.getStartDate()); // set the start date
        programme.setEndDate(request.getEndDate()); // set the end date (may be empty)
        if (request.getStatus() != null) { // a status was given
            programme.setStatus(request.getStatus()); // set it (otherwise a new programme stays ACTIVE)
        } // end of the status check
    } // end of applyDetails

    // Builds the response for one programme by counting its enrolments by status.
    private ProgrammeResponse toResponse(Programme p) { // p = the saved programme
        Long id = p.getProgrammeId(); // the programme's id
        return ProgrammeResponse.from(p, // the programme itself
                enrolmentRepository.countByProgramme_ProgrammeIdAndStatus(id, EnrolmentStatus.ACTIVE), // active total
                enrolmentRepository.countByProgramme_ProgrammeIdAndStatus(id, EnrolmentStatus.COMPLETED), // completed total
                enrolmentRepository.countByProgramme_ProgrammeIdAndStatus(id, EnrolmentStatus.WITHDRAWN)); // withdrawn total
    } // end of toResponse
} // end of the ProgrammeService class