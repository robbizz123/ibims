package com.affecto.ibims.controller; // the folder (package) this class lives in

import com.affecto.ibims.dto.EnrolmentRequest; // the data to enrol someone
import com.affecto.ibims.dto.EnrolmentStatusRequest; // the data to complete or withdraw someone
import com.affecto.ibims.dto.ParticipantResponse; // one participant line
import com.affecto.ibims.dto.ProgrammeDetailResponse; // programme plus participants
import com.affecto.ibims.dto.ProgrammeRequest; // the data from the programme form
import com.affecto.ibims.dto.ProgrammeResponse; // programme plus totals
import com.affecto.ibims.enums.ProgrammeStatus; // ACTIVE or CLOSED
import com.affecto.ibims.service.EnrolmentService; // the enrolment rules
import com.affecto.ibims.service.ProgrammeService; // the programme rules
import jakarta.validation.Valid; // makes Spring check the rules on the request data
import org.springframework.http.HttpStatus; // standard web status codes
import org.springframework.http.ResponseEntity; // a complete web answer: a status plus a body
import org.springframework.security.core.Authentication; // who is signed in
import org.springframework.web.bind.annotation.GetMapping; // handles GET requests (reading)
import org.springframework.web.bind.annotation.PathVariable; // reads a {value} from the address
import org.springframework.web.bind.annotation.PostMapping; // handles POST requests (creating)
import org.springframework.web.bind.annotation.PutMapping; // handles PUT requests (updating)
import org.springframework.web.bind.annotation.RequestBody; // reads the data sent with the request
import org.springframework.web.bind.annotation.RequestMapping; // sets the start of every address here
import org.springframework.web.bind.annotation.RequestParam; // reads a ?name=value from the address
import org.springframework.web.bind.annotation.RestController; // marks this class as a web controller

import java.util.List; // an ordered list of items

// Receives web requests about programmes and enrolments and hands the work to the services.
// Who may call each address is decided in SecurityConfig:
//   reading: every signed-in role; creating or changing: administrators and programme officers.
@RestController // every method here answers web requests
@RequestMapping("/api") // every address below starts with /api
public class ProgrammeController { // the controller layer of the Programme Tracking module

    private final ProgrammeService programmeService; // the programme rules
    private final EnrolmentService enrolmentService; // the enrolment rules

    // Spring supplies the two services (constructor injection).
    public ProgrammeController(ProgrammeService programmeService, EnrolmentService enrolmentService) {
        this.programmeService = programmeService; // keep the programme service
        this.enrolmentService = enrolmentService; // keep the enrolment service
    } // end of the constructor

    // GET /api/programmes?status=ACTIVE  ->  list programmes with their totals.
    @GetMapping("/programmes") // answers GET /api/programmes
    public List<ProgrammeResponse> list(@RequestParam(required = false) ProgrammeStatus status) { // the status filter is optional
        return programmeService.list(status); // the service does the work
    } // end of list

    // GET /api/programmes/3  ->  open one programme with its participants.
    @GetMapping("/programmes/{id}") // answers GET /api/programmes/3
    public ProgrammeDetailResponse detail(@PathVariable Long id) { // id is the number in the address
        return programmeService.detail(id); // the service does the work
    } // end of detail

    // POST /api/programmes  ->  create a programme.
    @PostMapping("/programmes") // answers POST /api/programmes
    public ResponseEntity<ProgrammeResponse> create(@Valid @RequestBody ProgrammeRequest request, // check the rules, then read the data
                                                    Authentication authentication) { // who is signed in
        ProgrammeResponse created = programmeService.create(request, authentication.getName()); // the service does the work
        return ResponseEntity.status(HttpStatus.CREATED).body(created); // 201 = Created
    } // end of create

    // PUT /api/programmes/3  ->  update a programme (also used to close it).
    @PutMapping("/programmes/{id}") // answers PUT /api/programmes/3
    public ProgrammeResponse update(@PathVariable Long id, // which programme
                                    @Valid @RequestBody ProgrammeRequest request, // check the rules, then read the data
                                    Authentication authentication) { // who is signed in
        return programmeService.update(id, request, authentication.getName()); // the service does the work
    } // end of update

    // POST /api/programmes/3/enrolments  ->  enrol a beneficiary in programme 3.
    @PostMapping("/programmes/{id}/enrolments") // answers POST /api/programmes/3/enrolments
    public ResponseEntity<ParticipantResponse> enrol(@PathVariable Long id, // which programme
                                                     @Valid @RequestBody EnrolmentRequest request, // check the rules, then read the data
                                                     Authentication authentication) { // who is signed in
        ParticipantResponse enrolled = enrolmentService.enrol(id, request, authentication.getName()); // the service does the work
        return ResponseEntity.status(HttpStatus.CREATED).body(enrolled); // 201 = Created
    } // end of enrol

    // PUT /api/enrolments/7/status  ->  mark enrolment 7 as completed or withdrawn.
    @PutMapping("/enrolments/{id}/status") // answers PUT /api/enrolments/7/status
    public ParticipantResponse updateStatus(@PathVariable Long id, // which enrolment
                                            @Valid @RequestBody EnrolmentStatusRequest request, // check the rules, then read the data
                                            Authentication authentication) { // who is signed in
        return enrolmentService.updateStatus(id, request, authentication.getName()); // the service does the work
    } // end of updateStatus
} // end of the ProgrammeController class