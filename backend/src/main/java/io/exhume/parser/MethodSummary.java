package io.exhume.parser;

import java.util.List;

/** Summary of a single method declaration (FR-04). */
public record MethodSummary(
    String name,
    String returnType,
    List<ParameterSummary> parameters,
    String accessModifier,
    boolean isStatic) {}
