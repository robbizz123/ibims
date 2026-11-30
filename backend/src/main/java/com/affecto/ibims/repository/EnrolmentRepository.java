package com.affecto.ibims.repository; // the folder (package) this interface lives in

import com.affecto.ibims.entity.Enrolment; // the table this repository reads and writes
import com.affecto.ibims.enums.EnrolmentStatus; // ACTIVE, COMPLETED or WITHDRAWN
import org.springframework.data.jpa.repository.JpaRepository; // gives save, findById, findAll and more for free
import org.springframework.data.jpa.repository.JpaSpecificationExecutor; // lets the service build searches with any mix of filters
import org.springframework.data.jpa.repository.Query; // lets us write our own search

import java.util.List; // an ordered list of items

// Our door to the enrolments table.
public interface EnrolmentRepository extends JpaRepository<Enrolment, Long>, JpaSpecificationExecutor<Enrolment> { // Long = the type of the id

    // Every enrolment of one programme, newest first. "Programme_ProgrammeId" means: the enrolment's programme, then its id.
    List<Enrolment> findByProgramme_ProgrammeIdOrderByEnrolmentDateDesc(Long programmeId);

    // Every enrolment of one beneficiary, newest first (used for the support history).
    List<Enrolment> findByBeneficiary_BeneficiaryIdOrderByEnrolmentDateDesc(Long beneficiaryId);

    // Is this beneficiary already in this programme with the given status? (used to block double enrolment)
    boolean existsByBeneficiary_BeneficiaryIdAndProgramme_ProgrammeIdAndStatus(
            Long beneficiaryId, Long programmeId, EnrolmentStatus status);

    // How many enrolments of one programme have a given status (used for the totals).
    long countByProgramme_ProgrammeIdAndStatus(Long programmeId, EnrolmentStatus status);

    // One query that counts enrolments for EVERY programme at once, grouped by programme and status.
    // Each row is [programmeId, status, count]. This avoids asking the database once per programme.
    @Query("select e.programme.programmeId, e.status, count(e) from Enrolment e group by e.programme.programmeId, e.status")
    List<Object[]> countsByProgrammeAndStatus();
} // end of the EnrolmentRepository interface