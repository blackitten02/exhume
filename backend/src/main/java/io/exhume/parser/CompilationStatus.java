package io.exhume.parser;

/** Outcome of the in-process compilation probe (FR-05). */
public enum CompilationStatus {
  /** Compiled without errors or warnings. */
  COMPILED,

  /** Compiled successfully but emitted warnings (e.g. unchecked raw-type usage). */
  COMPILED_WITH_WARNINGS,

  /** Did not compile; {@link CompilationProbe#diagnostics()} contains the error messages. */
  COMPILE_FAILED,

  /**
   * Probe was not attempted — either {@code javax.tools} is unavailable (JRE-only runtime) or an
   * unexpected exception was thrown. {@link CompilationProbe#diagnostics()} contains the reason.
   */
  NOT_ATTEMPTED
}
