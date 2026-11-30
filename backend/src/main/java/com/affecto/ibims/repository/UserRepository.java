package com.affecto.ibims.repository;

import com.affecto.ibims.entity.User;
import com.affecto.ibims.enums.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
    List<User> findByStatus(UserStatus status);
}