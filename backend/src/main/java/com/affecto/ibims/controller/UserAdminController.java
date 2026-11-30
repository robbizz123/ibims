package com.affecto.ibims.controller;

import com.affecto.ibims.dto.RoleRequest;
import com.affecto.ibims.dto.UserSummary;
import com.affecto.ibims.entity.User;
import com.affecto.ibims.enums.UserStatus;
import com.affecto.ibims.repository.UserRepository;
import com.affecto.ibims.service.AuditService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/users")
public class UserAdminController {

    private final UserRepository userRepository;
    private final AuditService auditService;

    public UserAdminController(UserRepository userRepository, AuditService auditService) {
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @GetMapping
    public List<UserSummary> list(@RequestParam(required = false) UserStatus status) {
        List<User> users = (status == null)
                ? userRepository.findAll()
                : userRepository.findByStatus(status);
        return users.stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .map(this::toSummary)
                .toList();
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approve(@PathVariable Long id,
                                     @Valid @RequestBody RoleRequest request,
                                     Authentication authentication) {
        Optional<User> found = userRepository.findById(id);
        if (found.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "User not found");
        }
        User user = found.get();
        if (user.getStatus() != UserStatus.PENDING) {
            return error(HttpStatus.CONFLICT, "Only pending accounts can be approved");
        }
        user.setRole(request.role());
        user.setStatus(UserStatus.ACTIVE);
        userRepository.save(user);
        auditService.log(authentication.getName(), "APPROVE_USER", "User", user.getUserId());
        return ResponseEntity.ok(toSummary(user));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<?> reject(@PathVariable Long id, Authentication authentication) {
        Optional<User> found = userRepository.findById(id);
        if (found.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "User not found");
        }
        User user = found.get();
        if (user.getStatus() != UserStatus.PENDING) {
            return error(HttpStatus.CONFLICT, "Only pending accounts can be rejected");
        }
        userRepository.delete(user);
        auditService.log(authentication.getName(), "REJECT_USER", "User", id);
        return ResponseEntity.ok(Map.of("message", "Account rejected and removed"));
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<?> changeRole(@PathVariable Long id,
                                        @Valid @RequestBody RoleRequest request,
                                        Authentication authentication) {
        Optional<User> found = userRepository.findById(id);
        if (found.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "User not found");
        }
        User user = found.get();
        if (isSelf(user, authentication)) {
            return error(HttpStatus.CONFLICT, "You cannot change your own role");
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            return error(HttpStatus.CONFLICT, "Only active accounts can change role");
        }
        user.setRole(request.role());
        userRepository.save(user);
        auditService.log(authentication.getName(), "CHANGE_ROLE", "User", user.getUserId());
        return ResponseEntity.ok(toSummary(user));
    }

    @PostMapping("/{id}/deactivate")
    public ResponseEntity<?> deactivate(@PathVariable Long id, Authentication authentication) {
        Optional<User> found = userRepository.findById(id);
        if (found.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "User not found");
        }
        User user = found.get();
        if (isSelf(user, authentication)) {
            return error(HttpStatus.CONFLICT, "You cannot deactivate your own account");
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            return error(HttpStatus.CONFLICT, "Only active accounts can be deactivated");
        }
        user.setStatus(UserStatus.DEACTIVATED);
        userRepository.save(user);
        auditService.log(authentication.getName(), "DEACTIVATE_USER", "User", user.getUserId());
        return ResponseEntity.ok(toSummary(user));
    }

    @PostMapping("/{id}/reactivate")
    public ResponseEntity<?> reactivate(@PathVariable Long id, Authentication authentication) {
        Optional<User> found = userRepository.findById(id);
        if (found.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "User not found");
        }
        User user = found.get();
        if (user.getStatus() != UserStatus.DEACTIVATED) {
            return error(HttpStatus.CONFLICT, "Only deactivated accounts can be reactivated");
        }
        user.setStatus(UserStatus.ACTIVE);
        userRepository.save(user);
        auditService.log(authentication.getName(), "REACTIVATE_USER", "User", user.getUserId());
        return ResponseEntity.ok(toSummary(user));
    }

    private boolean isSelf(User user, Authentication authentication) {
        return user.getEmail().equals(authentication.getName());
    }

    private ResponseEntity<Map<String, Object>> error(HttpStatus status, String text) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", text);
        return ResponseEntity.status(status).body(body);
    }

    private UserSummary toSummary(User user) {
        return new UserSummary(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole() == null ? null : user.getRole().name(),
                user.getStatus().name(),
                user.getCreatedAt(),
                user.getLastLoginAt());
    }
}