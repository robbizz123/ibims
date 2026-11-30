package com.affecto.ibims.service;

import com.affecto.ibims.entity.AuditLog;
import com.affecto.ibims.repository.AuditLogRepository;
import com.affecto.ibims.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    public void log(String actorEmail, String action, String entityType, Long entityId) {
        userRepository.findByEmail(actorEmail).ifPresent(actor -> {
            AuditLog entry = new AuditLog();
            entry.setUser(actor);
            entry.setAction(action);
            entry.setEntityType(entityType);
            entry.setEntityId(entityId);
            auditLogRepository.save(entry);
        });
    }
}