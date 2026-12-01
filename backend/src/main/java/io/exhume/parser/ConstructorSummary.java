package io.exhume.parser;

import java.util.List;

/** Summary of a single constructor declaration (FR-04). */
public record ConstructorSummary(List<ParameterSummary> parameters, String accessModifier) {}
