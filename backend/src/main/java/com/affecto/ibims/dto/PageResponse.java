package com.affecto.ibims.dto;

import java.util.List;

/**
 * PageResponse is the envelope for ONE PAGE of results. Lists of beneficiaries can be long,
 * so the server sends them a page at a time and tells the screen how many there are in all.
 * <p>
 * The <T> means "any kind of item": here it will hold BeneficiaryResponse objects, but the
 * same envelope can carry users or programmes later.
 */
public record PageResponse<T>(
        List<T> items, // the records on this page
        int page, // which page this is (counting from 0)
        int size, // how many records fit on a page
        long totalItems, // how many records match in total
        int totalPages) { // how many pages there are in total
}