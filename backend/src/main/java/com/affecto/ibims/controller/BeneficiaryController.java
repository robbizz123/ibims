package com.affecto.ibims.controller;

import com.affecto.ibims.dto.BeneficiaryDetailResponse;
import com.affecto.ibims.dto.BeneficiaryRequest;
import com.affecto.ibims.dto.BeneficiaryResponse;
import com.affecto.ibims.dto.PageResponse;
import com.affecto.ibims.entity.Beneficiary;
import com.affecto.ibims.enums.RecordStatus;
import com.affecto.ibims.service.BeneficiaryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The controller receives web requests about beneficiaries and sends back answers.
 * It does very little itself: it hands the real work to BeneficiaryService.
 * Who may call each address is decided in SecurityConfig:
 *   - registering (POST): administrators and programme officers;
 *   - searching and opening records (GET): any signed-in user, but what they SEE depends on role.
 */
@RestController
@RequestMapping("/api/beneficiaries")
public class BeneficiaryController {

    private final BeneficiaryService beneficiaryService;

    public BeneficiaryController(BeneficiaryService beneficiaryService) {
        this.beneficiaryService = beneficiaryService;
    }

    // Administrators and programme officers may see every field. Everyone else (management)
    // gets the restricted version. "Authority" is Spring's word for a role, written ROLE_NAME.
    private boolean hasFullAccess(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMINISTRATOR")
                        || a.getAuthority().equals("ROLE_PROGRAMME_OFFICER"));
    }

    // POST /api/beneficiaries  ->  register a new beneficiary.
    // @Valid makes Spring check the rules in BeneficiaryRequest first; if any rule is broken,
    // GlobalExceptionHandler answers with 400 and the list of field errors.
    @PostMapping
    public ResponseEntity<?> register(@Valid @RequestBody BeneficiaryRequest request,
                                      Authentication authentication) {

        // Step 1: is this beneficiary already registered? (names + phone + email all match)
        List<Beneficiary> duplicates = beneficiaryService.findDuplicates(request);

        // Step 2: a duplicate is a duplicate. We never save it. We answer 409 (Conflict)
        // and include the existing record, so the officer can find it instead.
        if (!duplicates.isEmpty()) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("message", "This beneficiary is already registered");
            body.put("duplicates", duplicates.stream().map(BeneficiaryResponse::from).toList());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
        }

        // Step 3: no duplicate, so save it. authentication.getName() is the email of the
        // signed-in user.
        Beneficiary saved = beneficiaryService.register(request, authentication.getName());

        // 201 = "Created". The body contains the new record, including its beneficiary number.
        return ResponseEntity.status(HttpStatus.CREATED).body(BeneficiaryResponse.from(saved));
    }

    // GET /api/beneficiaries?q=amina&status=ACTIVE&page=0&size=10  ->  search.
    // Every parameter is optional. @RequestParam reads them from the address.
    // With no parameters at all, the first page of ALL beneficiaries is returned.
    @GetMapping
    public PageResponse<BeneficiaryResponse> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) RecordStatus status,
            @RequestParam(required = false) Long programmeId, // optional: only beneficiaries enrolled in this programme
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        return beneficiaryService.search(q, status, programmeId, page, size, hasFullAccess(authentication)); // pass the programme filter on to the service
    }

    // GET /api/beneficiaries/5  ->  open the full record of beneficiary number 5.
    // {id} in the address is read into the "id" variable by @PathVariable.
    @GetMapping("/{id}")
    public ResponseEntity<?> detail(@PathVariable Long id, Authentication authentication) {
        Optional<BeneficiaryDetailResponse> detail =
                beneficiaryService.getDetail(id, hasFullAccess(authentication));

        // No such record: 404 = "Not Found".
        if (detail.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Beneficiary not found"));
        }
        return ResponseEntity.ok(detail.get());
    }
}