package com.affecto.ibims.service; // the folder (package) this class lives in

import com.affecto.ibims.config.ApiException; // our own error with a status and message
import com.affecto.ibims.dto.EnrolmentRequest; // the data to enrol someone
import com.affecto.ibims.dto.EnrolmentStatusRequest; // the data to complete or withdraw someone
import com.affecto.ibims.dto.ParticipantResponse; // one participant line
import com.affecto.ibims.entity.Beneficiary; // a beneficiary row
import com.affecto.ibims.entity.Enrolment; // an enrolment row
import com.affecto.ibims.entity.Programme; // a programme row
import com.affecto.ibims.entity.User; // a user row
import com.affecto.ibims.enums.EnrolmentStatus; // ACTIVE, COMPLETED or WITHDRAWN
import com.affecto.ibims.enums.ProgrammeStatus; // ACTIVE or CLOSED
import com.affecto.ibims.enums.RecordStatus; // beneficiary ACTIVE or DEACTIVATED
import com.affecto.ibims.repository.BeneficiaryRepository; // the beneficiaries table
import com.affecto.ibims.repository.EnrolmentRepository; // the enrolments table
import com.affecto.ibims.repository.ProgrammeRepository; // the programmes table
import com.affecto.ibims.repository.UserRepository; // the users table
import org.springframework.stereotype.Service; // marks this class as a service
import org.springframework.transaction.annotation.Transactional; // all steps succeed together or not at all

// The BUSINESS RULES for enrolments: enrolling a beneficiary and recording completion or withdrawal.
@Service // tells Spring to create one of these and hand it to whoever needs it
public class EnrolmentService { // the service layer of the Programme Tracking module

    private final EnrolmentRepository enrolmentRepository; // reads and writes enrolments
    private final ProgrammeRepository programmeRepository; // reads programmes
    private final BeneficiaryRepository beneficiaryRepository; // reads beneficiaries
    private final UserRepository userRepository; // reads users (for "recorded by")
    private final AuditService auditService; // writes the audit log

    // Spring supplies the five helpers (constructor injection).
    public EnrolmentService(EnrolmentRepository enrolmentRepository,
                            ProgrammeRepository programmeRepository,
                            BeneficiaryRepository beneficiaryRepository,
                            UserRepository userRepository,
                            AuditService auditService) {
        this.enrolmentRepository = enrolmentRepository; // keep the enrolments helper
        this.programmeRepository = programmeRepository; // keep the programmes helper
        this.beneficiaryRepository = beneficiaryRepository; // keep the beneficiaries helper
        this.userRepository = userRepository; // keep the users helper
        this.auditService = auditService; // keep the audit helper
    } // end of the constructor

    // Enrols a beneficiary in a programme.
    @Transactional // all steps succeed together or none is kept
    public ParticipantResponse enrol(Long programmeId, EnrolmentRequest request, String actorEmail) { // actorEmail = who is recording it
        Programme programme = programmeRepository.findById(programmeId) // look the programme up
                .orElseThrow(() -> ApiException.notFound("Programme not found")); // 404 if it does not exist
        Beneficiary beneficiary = beneficiaryRepository.findById(request.getBeneficiaryId()) // look the beneficiary up
                .orElseThrow(() -> ApiException.invalidField("beneficiaryId", "Choose a registered beneficiary")); // 400 under that box

        if (programme.getStatus() != ProgrammeStatus.ACTIVE) { // closed programmes take no new people
            throw ApiException.conflict("This programme is closed, so beneficiaries cannot be enrolled in it"); // 409
        } // end of the programme check
        if (beneficiary.getStatus() != RecordStatus.ACTIVE) { // deactivated records cannot be enrolled
            throw ApiException.conflict("This beneficiary's record is deactivated, so they cannot be enrolled"); // 409
        } // end of the beneficiary check
        if (enrolmentRepository.existsByBeneficiary_BeneficiaryIdAndProgramme_ProgrammeIdAndStatus(
                beneficiary.getBeneficiaryId(), programmeId, EnrolmentStatus.ACTIVE)) { // already in this programme right now?
            throw ApiException.conflict("This beneficiary is already enrolled in this programme"); // 409
        } // end of the double-enrolment check

        User actor = userRepository.findByEmail(actorEmail).orElseThrow(); // the signed-in person recording this

        Enrolment enrolment = new Enrolment(); // a new, empty enrolment
        enrolment.setBeneficiary(beneficiary); // who is enrolled
        enrolment.setProgramme(programme); // in which programme
        enrolment.setRecordedBy(actor); // who recorded it
        enrolment.setEnrolmentDate(request.getEnrolmentDate()); // the day they joined
        enrolment.setStatus(EnrolmentStatus.ACTIVE); // a new enrolment starts as active
        enrolment.setStatusDate(request.getEnrolmentDate()); // the status began on the day they joined
        Enrolment saved = enrolmentRepository.save(enrolment); // save it and get its id

        auditService.log(actorEmail, "ENROL_BENEFICIARY", "Enrolment", saved.getEnrolmentId()); // record who did it
        return ParticipantResponse.from(saved); // answer with the new participant line
    } // end of enrol

    // Records that an active enrolment was completed or the beneficiary withdrew.
    @Transactional // all steps succeed together or none is kept
    public ParticipantResponse updateStatus(Long enrolmentId, EnrolmentStatusRequest request, String actorEmail) { // enrolmentId = which one
        Enrolment enrolment = enrolmentRepository.findById(enrolmentId) // look it up
                .orElseThrow(() -> ApiException.notFound("Enrolment not found")); // 404 if it does not exist

        if (enrolment.getStatus() != EnrolmentStatus.ACTIVE) { // only active enrolments can change
            throw ApiException.conflict("Only active enrolments can be changed. This one is already "
                    + enrolment.getStatus().name().toLowerCase() + "."); // 409 with the current status
        } // end of the current-status check
        if (request.getStatus() == EnrolmentStatus.ACTIVE) { // "active" is not a valid new status here
            throw ApiException.invalidField("status", "Choose Completed or Withdrawn"); // 400 under the status box
        } // end of the new-status check
        if (request.getStatusDate().isBefore(enrolment.getEnrolmentDate())) { // cannot finish before joining
            throw ApiException.invalidField("statusDate",
                    "The date cannot be before the enrolment date (" + enrolment.getEnrolmentDate() + ")"); // 400 under the date box
        } // end of the date check

        enrolment.setStatus(request.getStatus()); // set COMPLETED or WITHDRAWN
        enrolment.setStatusDate(request.getStatusDate()); // set the day it happened
        Enrolment saved = enrolmentRepository.save(enrolment); // save the change

        auditService.log(actorEmail, "UPDATE_ENROLMENT_STATUS", "Enrolment", saved.getEnrolmentId()); // record who did it
        return ParticipantResponse.from(saved); // answer with the updated participant line
    } // end of updateStatus
} // end of the EnrolmentService class