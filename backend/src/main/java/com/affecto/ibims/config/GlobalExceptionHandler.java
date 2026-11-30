package com.affecto.ibims.config; // the folder (package) this class lives in

import org.springframework.http.HttpStatus; // the standard web status codes
import org.springframework.http.ResponseEntity; // a complete web answer: a status plus a body
import org.springframework.http.converter.HttpMessageNotReadableException; // thrown when the request body cannot be read
import org.springframework.web.bind.MethodArgumentNotValidException; // thrown when a @Valid rule is broken
import org.springframework.web.bind.annotation.ExceptionHandler; // marks a method as an error handler
import org.springframework.web.bind.annotation.RestControllerAdvice; // "watch every controller for errors"

import java.util.LinkedHashMap; // a map that keeps items in the order they were added
import java.util.Map; // a Map holds pairs of name -> value

@RestControllerAdvice // Spring applies this class to every controller
public class GlobalExceptionHandler { // all our error handling lives in this one place

    @ExceptionHandler(MethodArgumentNotValidException.class) // runs when a @Valid rule is broken
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) { // ex holds the details
        Map<String, String> errors = new LinkedHashMap<>(); // will hold field name -> message
        ex.getBindingResult().getFieldErrors().forEach(fieldError -> // go through every broken rule
                errors.merge(fieldError.getField(), // the field that broke the rule
                        String.valueOf(fieldError.getDefaultMessage()), // the message we wrote on the rule
                        (first, second) -> second.endsWith("is required") ? second : first)); // keep ONE message per field; "... is required" wins

        Map<String, Object> body = new LinkedHashMap<>(); // the answer we send back
        body.put("message", "Please correct the highlighted fields"); // the general message
        body.put("errors", errors); // the per-field messages
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body); // 400 = Bad Request
    } // end of handleValidation

    @ExceptionHandler(HttpMessageNotReadableException.class) // runs when the request body cannot even be read
    public ResponseEntity<Map<String, Object>> handleUnreadable(HttpMessageNotReadableException ex) { // for example a wrongly written date
        Map<String, Object> body = new LinkedHashMap<>(); // the answer we send back
        body.put("message", "Some values are in the wrong format. Dates must be written as year-month-day, for example 2012-05-14."); // a helpful message
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body); // 400 = Bad Request
    } // end of handleUnreadable

    @ExceptionHandler(ApiException.class) // runs when our own code throws an ApiException
    public ResponseEntity<Map<String, Object>> handleApi(ApiException ex) { // ex carries the status and message
        Map<String, Object> body = new LinkedHashMap<>(); // the answer we send back
        body.put("message", ex.getMessage()); // the message our code chose
        if (ex.getErrors() != null) { // only some errors point at specific form boxes
            body.put("errors", ex.getErrors()); // include the per-field messages
        } // end of the field-errors check
        return ResponseEntity.status(ex.getStatus()).body(body); // answer with the status our code chose
    } // end of handleApi
} // end of the GlobalExceptionHandler class