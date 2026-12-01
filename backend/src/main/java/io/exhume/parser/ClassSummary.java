package io.exhume.parser;

import java.util.List;

/** Summary of a single top-level class or interface (FR-04). */
public record ClassSummary(
    String name,
    boolean isInterface,
    String superclass,
    List<String> interfaces,
    List<FieldSummary> fields,
    List<MethodSummary> methods,
    List<ConstructorSummary> constructors,
    ControlFlowSummary controlFlow) {}
