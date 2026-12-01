package io.exhume.parser;

/** Thrown when an uploaded file fails pre-parse validation (FR-02). */
public class ValidationException extends Exception {

  public ValidationException(String message) {
    super(message);
  }
}
