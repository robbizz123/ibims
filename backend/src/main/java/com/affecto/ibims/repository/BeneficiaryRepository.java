package com.affecto.ibims.repository;

import com.affecto.ibims.entity.Beneficiary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

// A repository is our door to one database table (here: beneficiaries).
// JpaRepository gives us save, findById, findAll, delete and more for free.
// JpaSpecificationExecutor adds findAll(specification, pageable), which lets the service
// build a search with ANY combination of filters (words typed, status chosen, and so on).
public interface BeneficiaryRepository
        extends JpaRepository<Beneficiary, Long>, JpaSpecificationExecutor<Beneficiary> {

    // DUPLICATE CHECK when the new beneficiary HAS an email:
    // same first name, same last name (capital letters ignored), same phone and same email.
    List<Beneficiary> findByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndPhoneAndEmail(
            String firstName, String lastName, String phone, String email);

    // DUPLICATE CHECK when the new beneficiary has NO email:
    // same names and phone, and the existing record also has no email.
    List<Beneficiary> findByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndPhoneAndEmailIsNull(
            String firstName, String lastName, String phone);
}