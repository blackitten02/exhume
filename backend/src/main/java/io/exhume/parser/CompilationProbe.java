package io.exhume.parser;

import java.util.List;

/**
 * Result of the in-process Java compilation probe (FR-05).
 *
 * @param status one of the four {@link CompilationStatus} outcomes
 * @param diagnostics compiler messages; empty when {@code status} is {@link
 *     CompilationStatus#COMPILED}
 */
public record CompilationProbe(CompilationStatus status, List<String> diagnostics) {}
