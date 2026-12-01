# Spec 01 — Ingest & Parser: Requirements

## Overview
This feature covers the first stage of the EXHUME pipeline: accepting a legacy Java source file from
the user, validating it, parsing it with JavaParser at `LanguageLevel.JAVA_1_4`, and producing a
structured AST summary that the reverse-spec stage will consume later. It also covers the sample
legacy Java files used to test the parser before the rest of the pipeline is built.

---

## Functional Requirements

### FR-01 File Upload
- The user can upload a single `.java` file through the frontend.
- The file is sent to the backend as a multipart HTTP POST to `POST /api/v1/ingest`.
- No build systems, ZIP archives, or multi-file projects are accepted.

### FR-02 File Validation
The backend validates the uploaded file before parsing. It rejects files that:
- Are not named with a `.java` extension
- Exceed 100 KB in size
- Are empty or contain only whitespace

Validation failures return HTTP 400 with a human-readable error message.

### FR-03 Legacy Java Parsing
- JavaParser parses the file with `LanguageLevel.JAVA_1_4` set in `ParserConfiguration`.
- If parsing fails (a true syntax error), the pipeline stops and returns a clear error response
  that includes the line number, column, and error message from JavaParser.
- If the file parses successfully but JavaParser's Java 1.4 validator flags unexpected constructs
  (e.g. generics, annotations, enhanced-for), those are collected as **warnings** and surfaced in
  the response. The pipeline continues.

### FR-04 AST Extraction
From a successfully parsed file, the backend extracts:
- **Classes and interfaces:** name, whether it is an interface, superclass name, list of implemented interface names
- **Fields:** name, declared type, access modifier, whether static, whether final
- **Methods:** name, return type, parameter names and types, access modifier, whether static
- **Constructors:** parameter names and types, access modifier
- **Control flow indicators:** counts of `for` loops, `while` loops, `do-while` loops, `if` statements, `switch` statements, and `try/catch` blocks

Type names are taken as written in the source. No cross-file type resolution is performed.

### FR-05 Compilation Probe
After successful parsing and extraction, the backend attempts to compile the uploaded source using
`javax.tools` (JDK 21's in-process Java compiler). The result is included in the response:
- `COMPILED` — compiled without errors
- `COMPILED_WITH_WARNINGS` — compiled but produced warnings (e.g. unchecked raw types)
- `COMPILE_FAILED` — did not compile; error messages are included
- `NOT_ATTEMPTED` — reserved for future use

This probe determines which verification modes will be available in later pipeline stages. It does
not block the ingest pipeline — parsing and extraction proceed regardless of compilation outcome.

### FR-06 AST Summary Response
The backend returns a JSON response containing:
- The `ParseResult` (see design for structure)
- A list of parse/validation warnings
- The `compilationProbe` outcome and any compiler messages
- The original source text

### FR-07 Readable AST Display
The frontend displays the AST summary under the "Summoning the Spirit" stage of the séance UI.
Each class, field, and method is shown with its key properties in a readable, human-friendly format
(not raw JSON). Parse warnings are shown with an amber indicator. The compilation probe result is
shown as a labelled badge: green for `COMPILED`, amber for `COMPILED_WITH_WARNINGS`, red for
`COMPILE_FAILED`.

### FR-08 Error Reporting
If validation (FR-02) or parsing (FR-03) fails:
- The frontend shows the error message clearly inside the upload stage panel.
- The pipeline does not advance.
- The user can upload a different file and try again without refreshing the page.

### FR-09 Sample Legacy Java Files
The `samples/` directory contains hand-written Java 1.4-era source files used to validate the parser
before the rest of the pipeline is built. See Non-Functional Requirements for the required coverage.

---

## Non-Functional Requirements

### NFR-01 Single-file constraint
Multi-file parsing is not supported. If a file imports non-standard-library classes, those imports
are listed as-is but not resolved.

### NFR-02 No execution at this stage
The ingest stage does not execute the uploaded code. The compilation probe compiles in-memory but
does not run the resulting class.

### NFR-03 Transparency of limitations
The UI makes clear that:
- Only a single file is supported
- Type resolution across files is not performed
- Some Java 1.4 constructs may produce warnings due to JavaParser's grammar overlap with later versions

### NFR-04 Sample file coverage
The `samples/` directory must contain at least two files before JavaParser integration is tested:

**Sample A — `SimpleCalculator.java`:** A Java 1.4-era class with:
- At least two fields (one static, one instance)
- A constructor
- At least three methods (one `static`, one `private`)
- A `for` loop, an `if/else` block, and a `try/catch` block
- Raw type usage (e.g. `java.util.Vector` without generics)
- No `enum` or `assert` as identifiers, so it can compile on JDK 21

**Sample B — `LegacyInventory.java`:** A Java 1.4-era class with:
- Multiple classes in one file (one public, one package-private helper)
- A `while` loop and a `switch` statement
- An `implements` relationship (implements a hand-written interface in the same file)
- Intentionally uses `enum` as a variable name, so it **cannot** compile on JDK 21 (tests the
  `COMPILE_FAILED` path)

---

## Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-01 | Uploading `SimpleCalculator.java` returns HTTP 200, a populated `ParseResult`, and `compilationProbe: COMPILED` or `COMPILED_WITH_WARNINGS` |
| AC-02 | Uploading `LegacyInventory.java` returns HTTP 200, a populated `ParseResult`, and `compilationProbe: COMPILE_FAILED` with an error message |
| AC-03 | Uploading a non-`.java` file returns HTTP 400 |
| AC-04 | Uploading a file over 100 KB returns HTTP 400 |
| AC-05 | Uploading a file with a syntax error returns HTTP 422 with line/column and message |
| AC-06 | A file using generics parses successfully and produces a warning in the response |
| AC-07 | The frontend renders class name, fields, methods, and control flow counts for a valid upload |
| AC-08 | The compilation probe badge is visible and correctly coloured in the UI |
| AC-09 | Parse warnings are shown in the UI without blocking pipeline progress |
| AC-10 | The user can re-upload after any error without a page refresh |
