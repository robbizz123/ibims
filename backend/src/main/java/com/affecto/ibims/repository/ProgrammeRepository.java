package com.affecto.ibims.repository; // the folder (package) this interface lives in

import com.affecto.ibims.entity.Programme; // the table this repository reads and writes
import com.affecto.ibims.enums.ProgrammeStatus; // ACTIVE or CLOSED
import org.springframework.data.jpa.repository.JpaRepository; // gives save, findById, findAll and more for free

import java.util.List; // an ordered list of items

// Our door to the programmes table. Spring writes the SQL from the method names.
public interface ProgrammeRepository extends JpaRepository<Programme, Long> { // Long = the type of the id

    boolean existsByNameIgnoreCase(String name); // is there already a programme with this name (capitals ignored)?

    boolean existsByNameIgnoreCaseAndProgrammeIdNot(String name, Long programmeId); // same, but ignoring the programme itself (for updates)

    List<Programme> findAllByOrderByNameAsc(); // every programme, A to Z

    List<Programme> findByStatusOrderByNameAsc(ProgrammeStatus status); // programmes with one status, A to Z
} // end of the ProgrammeRepository interface