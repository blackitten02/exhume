# Requirements — Spec 02: Modernize and Verify

## Goal

Extend EXHUME beyond ingestion so that it can apply two conservative modernization transformations to legacy Java source code, compile-check the result, and present the original and modernized source to the user.

The original uploaded source must never be overwritten.

## Scope

This specification covers only:

1. Renaming identifiers that conflict with Java keywords introduced after Java 1.4.
2. Adding generics to raw collection declarations when the element type can be inferred safely.
3. Compiling the modernized source and reporting diagnostics.
4. Showing the original source, modernized source, applied changes, and compilation results in the frontend.

Loop modernization, streams, records, LLM-based rewriting, and broad refactoring are explicitly out of scope.

## Functional Requirements

### FR-01: Preserve Original Source

- The system shall retain the uploaded source exactly as received.
- Modernization shall produce a separate source string.
- The original source shall remain available in the response.
- A failed transformation shall not destroy or replace the original source.

### FR-02: Rename Post-Java-1.4 Keywords

- The system shall detect identifiers that are valid Java 1.4 identifiers but conflict with keywords in modern Java.
- The initial supported case shall include `enum`.
- The system shall rename the declaration and references belonging to the same variable.
- The default replacement for `enum` shall be `enumValue`.
- The system shall not change matching text inside comments or string literals.
- The system shall not rename unrelated identifiers merely because they have the same spelling.
- If the system cannot establish the identifier's scope and references safely, it shall leave that occurrence unchanged and report that it was skipped.
- The system shall record each applied rename in the modernization report.

### FR-03: Add Generics to Safely Inferable Collections

- The system shall detect supported raw collection declarations.
- The initial supported collection shall be `java.util.Vector`.
- The system shall add a type argument only when the element type can be established confidently from the source.
- For the LegacyInventory sample, the system should infer `Item` from the inserted `Item` objects and compatible usage.
- The system shall not guess an element type when evidence is missing or conflicting.
- When the element type cannot be established safely, the raw collection shall remain unchanged and the reason shall be reported.
- Where a collection's generic type makes a cast redundant, the system may remove that cast only when the cast is demonstrably safe.
- The system shall record each applied generic conversion in the modernization report.

### FR-04: Modernization Result

The modernization result shall contain:

- Original source.
- Modernized source.
- A list of applied transformations.
- A list of skipped transformations and their reasons.
- Compilation result for the original source.
- Compilation result for the modernized source.

The system shall distinguish between a successful transformation and successful compilation.

### FR-05: Compile-Check Modernized Source

- The system shall compile-check the modernized source using the existing compilation-probe approach.
- Compilation shall be performed without executing the uploaded program.
- The system shall report compilation status and diagnostics.
- The system shall not report success if the compiler reports errors.
- The system shall retain the original compilation result for comparison.

### FR-06: Modernization API

- The system shall expose a modernization endpoint under `/api/v1`.
- The endpoint shall accept the uploaded Java source file using the multipart field name `file`.
- It shall use the existing file validation and parsing pipeline.
- Validation and parsing errors shall be returned using the existing error-response conventions.
- A successful request shall return the modernization result.

### FR-07: Frontend Before/After View

- After a successful modernization request, the frontend shall show the original source and modernized source.
- It shall show the transformations applied and any transformations skipped.
- It shall show original and modernized compilation statuses and diagnostics.
- It shall allow the user to return to the upload stage.
- The frontend shall display compilation failure honestly; it shall not describe failed output as successfully modernized and verified.

## Non-Functional Requirements

### NFR-01: Conservative Transformation

Correctness takes priority over the number of transformations. When the system cannot safely determine what to change, it shall skip the transformation rather than guess.

### NFR-02: No Execution

Uploaded Java code shall never be executed. Compilation is permitted only as a verification probe.

### NFR-03: Compatibility

The implementation shall use the existing Java, Spring Boot, JavaParser, React, and TypeScript project stack. It shall reuse existing validation, parsing, and compilation functionality wherever practical.

### NFR-04: Testability

Each transformation shall have unit tests covering successful transformations, skipped transformations, and cases where unrelated source text must remain unchanged.

## Acceptance Criteria

1. Uploading `LegacyInventory.java` produces a separate modernized source file.
2. The `enum` variable declaration and its references are consistently renamed.
3. The string `"enum"` and comments containing the word `enum` remain unchanged.
4. The raw `Vector` is converted to `Vector<Item>` when the source provides sufficient evidence.
5. The unnecessary `Item` cast is removed only if the implementation can establish that it is safe.
6. The original source remains unchanged and is included in the response.
7. The modernized source is compiled using the existing compilation-probe approach.
8. The frontend displays both source versions and both compilation results.
9. If a transformation cannot be applied safely, it is skipped and explained.
10. Automated backend tests pass and the frontend production build succeeds.
