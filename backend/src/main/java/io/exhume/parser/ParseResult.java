package io.exhume.parser;

import java.util.List;

/**
 * Full result of the ingest pipeline stage, returned as the HTTP 200 body (FR-06).
 *
 * @param originalSource the uploaded source text, echoed back verbatim
 * @param classes extracted summaries of all top-level types
 * @param warnings non-fatal Java-1.4 compatibility warnings from the parser
 * @param compilationProbe outcome of the in-process {@code javax.tools} compilation attempt
 */
public record ParseResult(
    String originalSource,
    List<ClassSummary> classes,
    List<String> warnings,
    CompilationProbe compilationProbe) {}
