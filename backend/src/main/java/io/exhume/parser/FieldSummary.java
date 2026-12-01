package io.exhume.parser;

/** Summary of a single field declaration (FR-04). */
public record FieldSummary(
    String name, String type, String accessModifier, boolean isStatic, boolean isFinal) {}
