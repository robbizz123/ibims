package com.affecto.ibims.entity;

import com.affecto.ibims.enums.RecordStatus;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Beneficiary is an ENTITY: one object of this class is one row in the "beneficiaries"
 * table. Spring Data JPA (Hibernate) creates and fills the table from the fields below.
 */
@Entity
@Table(name = "beneficiaries")
public class Beneficiary {

    // The primary key: a number the database creates automatically (1, 2, 3, ...).
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long beneficiaryId;

    // The unique number people see, for example AFF-2026-000001.
    // unique = true means the database refuses two records with the same number.
    @Column(unique = true)
    private String beneficiaryNumber;

    // nullable = false means the database refuses a record that has no value here.
    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    private LocalDate dateOfBirth;

    private String gender;

    // Contact details. Several beneficiaries may share a parent's phone and email.
    private String phone;

    // Optional: stays empty (null) when the beneficiary has no email.
    private String email;

    private String location;

    // Stored as readable text (ACTIVE or DEACTIVATED) instead of a number.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RecordStatus status = RecordStatus.ACTIVE;

    // When the record was created; filled in automatically.
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt;

    // Many beneficiaries can be registered by ONE user. LAZY means the user is only loaded
    // from the database when we actually ask for it. The column is called "registered_by".
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "registered_by")
    private User registeredBy;

    // Getters read a field and setters change it. Spring and Hibernate need them.
    public Long getBeneficiaryId() { return beneficiaryId; }
    public void setBeneficiaryId(Long beneficiaryId) { this.beneficiaryId = beneficiaryId; }

    public String getBeneficiaryNumber() { return beneficiaryNumber; }
    public void setBeneficiaryNumber(String beneficiaryNumber) { this.beneficiaryNumber = beneficiaryNumber; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public RecordStatus getStatus() { return status; }
    public void setStatus(RecordStatus status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public User getRegisteredBy() { return registeredBy; }
    public void setRegisteredBy(User registeredBy) { this.registeredBy = registeredBy; }
}