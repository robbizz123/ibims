package com.affecto.ibims.dto;

import com.affecto.ibims.enums.Role;
import jakarta.validation.constraints.NotNull;

public record RoleRequest(@NotNull(message = "Role is required") Role role) {
}