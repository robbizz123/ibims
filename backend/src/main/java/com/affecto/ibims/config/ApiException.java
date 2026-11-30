package com.affecto.ibims.config; // the folder (package) this class lives in

import org.springframework.http.HttpStatus; // the standard web status codes, such as 404 and 409

import java.util.Map; // a Map holds pairs of name -> value

// An error our own code throws to say "answer the request with THIS status and message".
public class ApiException extends RuntimeException { // RuntimeException = an error that needs no special declaring

    private final HttpStatus status; // the status code to answer with, for example 404 or 409
    private final Map<String, String> errors; // optional per-field messages, for example endDate -> "..."

    // Private: the helper methods below are the only way to create one.
    private ApiException(HttpStatus status, String message, Map<String, String> errors) { // the full constructor
        super(message); // pass the message up to RuntimeException
        this.status = status; // remember the status
        this.errors = errors; // remember the field errors (may be null)
    } // end of the constructor

    // 404: the thing asked for does not exist.
    public static ApiException notFound(String message) { // called like ApiException.notFound("...")
        return new ApiException(HttpStatus.NOT_FOUND, message, null); // 404 with no field errors
    } // end of notFound

    // 409: the request clashes with the current data (for example "already enrolled").
    public static ApiException conflict(String message) { // called like ApiException.conflict("...")
        return new ApiException(HttpStatus.CONFLICT, message, null); // 409 with no field errors
    } // end of conflict

    // 400 with a message to show under one specific box of a form.
    public static ApiException invalidField(String field, String message) { // field = the name of the form box
        return new ApiException(HttpStatus.BAD_REQUEST, // 400 = the client sent something unacceptable
                "Please correct the highlighted fields", // the general message
                Map.of(field, message)); // the one field and its message
    } // end of invalidField

    public HttpStatus getStatus() { return status; } // lets the error handler read the status
    public Map<String, String> getErrors() { return errors; } // lets the error handler read the field errors
} // end of the ApiException class