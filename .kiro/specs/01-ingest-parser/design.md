# Spec 01 — Ingest & Parser: Design

## Component Overview

```
Frontend                     Backend
─────────────────────────────────────────────────────
Uploader.tsx
  │  multipart POST /api/v1/ingest
  ▼
                        IngestController.java
                              │
                        FileValidator.java          ← validates extension, size, emptiness
                              │
                        LegacyJavaParser.java       ← wraps JavaParser with LanguageLevel.JAVA_1_4
                              │
                        AstExtractor.java           ← walks the AST, produces ParseResult record
                              │
                        CompilationProbeService.java ← compiles source in-process via javax.tools;
                              │                        result stored in compilationProbe on ParseResult
                        (returns JSON)
  ▼
SpecViewer.tsx (later)
AstSummaryPanel.tsx      ← displays ParseResult in the séance UI; shows compilationProbe badge
```

---

## Backend Design

### `IngestController`
- Spring `@RestController` mapped to `POST /api/v1/ingest`
- Accepts `MultipartFile`
- Delegates in order: `FileValidator` → `LegacyJavaParser` → `AstExtractor` → `CompilationProbeService`
- Attaches the returned `CompilationProbe` to the `ParseResult` before serialisation
- Returns `ParseResult` serialised to JSON, or an `ErrorResponse` on failure
- CORS is configured to allow requests from `http://localhost:5173` (the Vite dev server)
- No business logic lives here; it only orchestrates and handles exceptions

### `FileValidator`
- Checks file extension (must end in `.java`)
- Checks file size (must be ≤ 100 KB)
- Checks content is not blank
- Throws a checked `ValidationException` with a user-facing message on failure

### `LegacyJavaParser`
- Wraps `com.github.javaparser.JavaParser`
- Configures `ParserConfiguration` with `LanguageLevel.JAVA_1_4`
- Returns a `ParseOutcome` containing:
  - The `CompilationUnit` (JavaParser's AST root) if parsing succeeded
  - A list of `ParseProblem` (errors) and a list of `ValidationProblem` (warnings about non-1.4 constructs)
- If there are parse errors, throws `ParseFailureException` with the first error's message and line/column

### `AstExtractor`
- Accepts a `CompilationUnit`
- Uses JavaParser's visitor API to walk the AST
- Produces a `ParseResult` record (see Data Model below)
- Handles the case where the top-level type is an interface as well as a class

### `CompilationProbeService`
- Accepts the uploaded source text as a `String`
- Uses `javax.tools.JavaCompiler` (obtained via `ToolProvider.getSystemJavaCompiler()`) to compile
  the source entirely in-process — no temp files written to disk, no child process spawned
- Compilation is performed against an in-memory `JavaFileManager`; the resulting bytecode is
  discarded immediately and **never executed**
- Returns a `CompilationProbe` record (see Data Model below)
- Populates `status` with one of four outcomes:
  - `COMPILED` — compiler returned exit code 0 with no diagnostics
  - `COMPILED_WITH_WARNINGS` — compiler returned exit code 0 but emitted `WARNING`-level diagnostics
  - `COMPILE_FAILED` — compiler returned a non-zero exit code; `diagnostics` contains the error messages
  - `NOT_ATTEMPTED` — `ToolProvider.getSystemJavaCompiler()` returned `null` (JRE instead of JDK),
    or an unexpected exception was thrown; `diagnostics` contains the reason
- The probe runs **after** `AstExtractor` succeeds; a probe failure never blocks the ingest response
- Called by `IngestController`; the returned `CompilationProbe` is attached to the `ParseResult`
  before serialisation

### Data Model

```java
// All records live in io.exhume.parser

record ParseResult(
    String originalSource,
    List<ClassSummary> classes,
    List<String> warnings,       // non-fatal parse/validation messages
    CompilationProbe compilationProbe
)

record CompilationProbe(
    CompilationStatus status,
    List<String> diagnostics     // compiler error/warning messages; empty when status is COMPILED
)

enum CompilationStatus {
    COMPILED,              // compiled without errors or warnings
    COMPILED_WITH_WARNINGS, // compiled successfully but emitted warnings (e.g. unchecked raw types)
    COMPILE_FAILED,        // did not compile; diagnostics contains error messages
    NOT_ATTEMPTED          // javax.tools unavailable (JRE-only runtime) or unexpected exception
}

record ClassSummary(
    String name,
    boolean isInterface,
    String superclass,           // null if none / extends Object
    List<String> interfaces,
    List<FieldSummary> fields,
    List<MethodSummary> methods,
    List<ConstructorSummary> constructors,
    ControlFlowSummary controlFlow
)

record FieldSummary(
    String name,
    String type,
    String accessModifier,
    boolean isStatic,
    boolean isFinal
)

record MethodSummary(
    String name,
    String returnType,
    List<ParameterSummary> parameters,
    String accessModifier,
    boolean isStatic
)

record ConstructorSummary(
    List<ParameterSummary> parameters,
    String accessModifier
)

record ParameterSummary(String name, String type)

record ControlFlowSummary(
    int forLoops,
    int whileLoops,
    int doWhileLoops,
    int ifStatements,
    int switchStatements,
    int tryCatchBlocks
)
```

### Error Response

```java
record ErrorResponse(String stage, String message, String detail)
// stage: "VALIDATION" | "PARSE" | "EXTRACTION" | "PROBE"
```

---

## Frontend Design

### `Uploader.tsx`
- Renders a drag-and-drop zone and a file-input button
- Accepts `.java` files only (HTML `accept` attribute)
- On file selection, shows the filename and a "Summon" button
- On submit, calls `POST /api/v1/ingest` with `FormData`
- Shows a loading state ("Contacting the spirits…") while the request is in flight
- On success: passes `ParseResult` up to `App.tsx` state; advances the pipeline to the AST summary stage
- On error: shows the `ErrorResponse.message` inline, stays on the upload stage

### `AstSummaryPanel.tsx`
- Receives `ParseResult` as a prop
- Renders each `ClassSummary` as an expandable section
- Fields, methods, constructors each have their own sub-section
- Control flow counts shown as a small summary row
- Warnings shown as a dismissible amber notice at the top of the panel
- **Compilation probe badge** shown directly below the warnings row:
  - Green badge labelled `COMPILED` or `COMPILED_WITH_WARNINGS` (amber) — satisfies AC-08
  - Red badge labelled `COMPILE_FAILED` with the first diagnostic message shown as a tooltip or
    inline sub-text
  - Grey badge labelled `NOT ATTEMPTED` with a brief explanation
  - Badge visibility is unconditional; it is always present so the user always knows which
    verification modes will be available in later pipeline stages (supports FR-07)
- Séance theme: dark card background, candle-flicker CSS animation on the section headers

### State flow in `App.tsx`
```
stage: "upload" → "parsing" → "ast-ready" → (later stages)
parseResult: null | ParseResult
parseError: null | string
```

---

## API Contract

### `POST /api/v1/ingest`
**Request:** `multipart/form-data`, field name `file`

**CORS:** `http://localhost:5173` is the only allowed origin during development.

**Success response (HTTP 200):**
```json
{
  "originalSource": "public class Hello { ... }",
  "classes": [
    {
      "name": "Hello",
      "isInterface": false,
      "superclass": null,
      "interfaces": [],
      "fields": [],
      "methods": [
        {
          "name": "main",
          "returnType": "void",
          "parameters": [{ "name": "args", "type": "String[]" }],
          "accessModifier": "public",
          "isStatic": true
        }
      ],
      "constructors": [],
      "controlFlow": {
        "forLoops": 0, "whileLoops": 0, "doWhileLoops": 0,
        "ifStatements": 0, "switchStatements": 0, "tryCatchBlocks": 0
      }
    }
  ],
  "warnings": [],
  "compilationProbe": {
    "status": "COMPILED",
    "diagnostics": []
  }
}
```

`compilationProbe.status` is always present. `diagnostics` is an empty array when `status` is
`COMPILED`; it contains compiler messages when `status` is `COMPILED_WITH_WARNINGS`, `COMPILE_FAILED`,
or `NOT_ATTEMPTED`. This field satisfies FR-05, FR-06, and the badge requirements of FR-07, AC-01,
AC-02, and AC-08.

**Error response (HTTP 400 or 422):**
```json
{
  "stage": "PARSE",
  "message": "Syntax error at line 12, column 5: expected ';'",
  "detail": "..."
}
```

---

## Assumptions & Constraints Documented Here

1. **JavaParser and Java 1.4:** JavaParser's `LanguageLevel.JAVA_1_4` configures the parser to
   validate against Java 1.4 rules. The grammar itself supports older syntax fine. Java 1.4 code
   does not use generics, enhanced-for, annotations, or enums — these will produce warnings if present.

2. **No execution of uploaded code:** The compilation probe compiles the source in-process using
   `javax.tools` to determine which verification modes will be available later. The resulting
   bytecode is discarded immediately and **never executed** at the ingest stage.

3. **Type resolution not attempted:** JavaParser's symbol solver is not configured. All types are
   represented as the string written in the source (e.g. `"Vector"` not `"java.util.Vector"`).

4. **Single top-level class assumption:** Legacy Java 1.4 files typically have one public class per
   file. The extractor processes all top-level types found, but the demo samples will have one each.
