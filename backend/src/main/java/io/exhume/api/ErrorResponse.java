package io.exhume.api;

/**
 * Returned as the HTTP 400 / 422 body when the ingest pipeline cannot proceed.
 *
 * @param stage the pipeline stage that failed: "VALIDATION" | "PARSE" | "EXTRACTION" | "PROBE"
 * @param message human-readable summary shown in the UI
 * @param detail additional technical detail (may be empty string)
 */
public record ErrorResponse(String stage, String message, String detail) {}
