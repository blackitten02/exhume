# Spec 01 — Ingest & Parser: Implementation Tasks

Tasks are ordered by dependency. Complete each one before starting the next unless marked as parallel.

---

## Task 1 — Backend project skeleton

Set up the Maven project for the backend.

- Create `backend/pom.xml` with:
  - Spring Boot 3 parent
  - Dependencies: `spring-boot-starter-web`, `com.github.javaparser:javaparser-core` (latest stable)
  - Google Java Format Maven plugin
- Create `backend/src/main/java/io/exhume/ExhumeApplication.java` (Spring Boot entry point)
- Create `backend/src/main/resources/application.properties` with `server.port=8080`
- Verify the app starts with `mvn spring-boot:run`

---

## Task 2 — File validation

Implement `FileValidator` in `io.exhume.parser`.

- Throw `ValidationException` (checked, defined in the same package) for:
  - Non-`.java` extension
  - Size > 100 KB
  - Blank content
- Write unit tests in `FileValidatorTest` covering each rejection case and one happy path

---

## Task 3 — JavaParser wrapper

Implement `LegacyJavaParser` in `io.exhume.parser`.

- Configure `ParserConfiguration` with `LanguageLevel.JAVA_1_4`
- Parse source text from a `String` (not a file path — the controller already has the bytes)
- Return a `ParseOutcome` record containing the `CompilationUnit`, list of parse problems, and list of validation problems
- Throw `ParseFailureException` (checked) if there are parse errors; include line/column in the message
- Write unit tests using small inline Java source strings:
  - A minimal valid `Hello World` class
  - A class with a syntax error (missing brace)
  - A class using generics (should parse but produce a warning)

---

## Task 4 — AST extractor

Implement `AstExtractor` in `io.exhume.parser`.

- Use JavaParser's `VoidVisitorAdapter` to walk the `CompilationUnit`
- Extract all data described in the `ParseResult` data model in `design.md`
- Return a fully populated `ParseResult` record
- Write unit tests for:
  - A class with fields, methods, and a constructor
  - A class with control flow (a `for` loop, an `if` statement, a `try/catch`)
  - An interface declaration

---

## Task 5a — Compilation probe

Implement `CompilationProbeService` in `io.exhume.parser`.

This task must be completed before Task 5 because `IngestController` attaches the probe result to
the `ParseResult` before returning the response.

- Obtain a `javax.tools.JavaCompiler` instance via `ToolProvider.getSystemJavaCompiler()`
- If the compiler is unavailable (JRE-only runtime), return a `CompilationProbe` with
  `status: NOT_ATTEMPTED` and a diagnostic message explaining the reason; do not throw
- Implement an in-memory `JavaFileManager` (extend `ForwardingJavaFileManager`) so that:
  - Source is provided as a `SimpleJavaFileObject` backed by the source `String`
  - Compiled bytecode is written to in-memory byte arrays and discarded after the probe completes
  - No files are written to disk and no child process is spawned
- Collect `Diagnostic<JavaFileObject>` entries from the compilation task
- Map the outcome to `CompilationStatus`:
  - Exit code 0 + no diagnostics → `COMPILED`
  - Exit code 0 + at least one `WARNING` or `NOTE` diagnostic → `COMPILED_WITH_WARNINGS`
  - Non-zero exit code → `COMPILE_FAILED`; include all `ERROR` diagnostic messages in `diagnostics`
  - Exception or null compiler → `NOT_ATTEMPTED`; include exception message in `diagnostics`
- Return a `CompilationProbe` record (defined in the data model in `design.md`)
- The service must **never** execute any compiled bytecode
- Write unit tests in `CompilationProbeServiceTest`:
  - A minimal valid class that compiles cleanly → `COMPILED`
  - `SimpleCalculator.java` (from NFR-04) → `COMPILED` or `COMPILED_WITH_WARNINGS`
  - `LegacyInventory.java` (from NFR-04, uses `enum` as identifier) → `COMPILE_FAILED` with
    at least one diagnostic message
  - A class with deliberate syntax error → `COMPILE_FAILED`
  - Simulate unavailable compiler → `NOT_ATTEMPTED`

---

## Task 5 — Ingest REST endpoint

Implement `IngestController` in `io.exhume.api`.

- Map `POST /api/v1/ingest` to accept `MultipartFile file`
- Orchestrate: `FileValidator` → `LegacyJavaParser` → `AstExtractor` → `CompilationProbeService`
- Attach the `CompilationProbe` returned by `CompilationProbeService` to the `ParseResult` before
  serialising the response (the probe result is part of the JSON contract — see `design.md`)
- Return `ParseResult` as JSON on success (HTTP 200); `compilationProbe` must always be present
- Catch `ValidationException` → HTTP 400 + `ErrorResponse`
- Catch `ParseFailureException` → HTTP 422 + `ErrorResponse`
- Configure CORS to allow requests from `http://localhost:5173`
- Write a minimal integration test using Spring's `MockMvc` for:
  - Happy path with `SimpleCalculator.java` — response includes `compilationProbe.status`
  - One error path (validation or parse failure)

---

## Task 6 — Frontend project skeleton

Set up the Vite + React + TypeScript + Tailwind project.

- Run `npm create vite@latest frontend -- --template react-ts` from the `exhume/` root
- Install Tailwind CSS and configure it
- Delete the Vite placeholder content (`App.css`, default `App.tsx` contents)
- Set up a base séance theme in `tailwind.config.ts`:
  - Background: near-black (`#0d0d0d`)
  - Accent: deep amber (`#c97d2a`) and ghost white (`#e8e8e8`)
  - Font: system serif or Google Fonts "Cinzel" if available
- Verify the dev server starts at port 5173

---

## Task 7 — Upload component

Implement `Uploader.tsx` in `frontend/src/components/`.

- File drag-and-drop zone with `accept=".java"`
- Shows selected filename after pick
- "Summon" button sends `FormData` to `POST http://localhost:8080/api/v1/ingest`
- Loading state: show a spinner and the text "Contacting the spirits…"
- On success: call an `onSuccess(result: ParseResult)` prop callback
- On error: render the error message in an amber error box; allow re-upload
- Define the `ParseResult` TypeScript type in `frontend/src/api/types.ts` matching the JSON contract
  in `design.md`; include `CompilationProbe` and `CompilationStatus` types

---

## Task 8 — AST summary display

Implement `AstSummaryPanel.tsx` in `frontend/src/components/`.

- Receives `ParseResult` as a prop
- Renders each class as a card with:
  - Class name and type (class / interface) as a header
  - Superclass and implemented interfaces (if any)
  - Fields section: name, type, modifiers
  - Methods section: signature (name, params, return type)
  - Constructors section: parameter list
  - Control flow row: counts only
- Warnings shown at the top as an amber dismissible banner
- **Compilation probe badge** shown directly below the warnings row (satisfies FR-07, AC-08):
  - Green for `COMPILED`, amber for `COMPILED_WITH_WARNINGS`, red for `COMPILE_FAILED`,
    grey for `NOT_ATTEMPTED`
  - `COMPILE_FAILED`: show the first diagnostic message as inline sub-text beneath the badge
  - The badge is always rendered so the user always knows which verification modes are available
- Apply séance theme: dark cards, amber text for section headers

---

## Task 9 — Pipeline state in App.tsx

Wire the upload and AST display together in `App.tsx`.

- Manage state: `stage`, `parseResult`, `parseError`
- Render `Uploader` when `stage === "upload"` or `stage === "error"`
- Render a loading indicator when `stage === "parsing"`
- Render `AstSummaryPanel` when `stage === "ast-ready"`
- Add a "Start Over" button on the AST summary view that resets state to `"upload"`

---

## Task 10 — Sample legacy Java file

Create `samples/HelloLegacy/HelloLegacy.java` — a hand-written Java 1.4-style console application.

Requirements for the sample:
- Uses raw types (e.g. `java.util.Vector` without generics)
- Has at least one field, two methods, one constructor, one `for` loop, and one `if` statement
- Compiles conceptually (does not need to run, but must be syntactically valid Java 1.4)
- Add `samples/HelloLegacy/README.md` describing what the program does

This sample is used for manual demo testing throughout the hackathon.

---

## Completion checklist

- [x] Task 1: Backend starts cleanly
- [x] Task 2: `FileValidator` unit tests pass
- [x] Task 3: `LegacyJavaParser` unit tests pass
- [x] Task 4: `AstExtractor` unit tests pass
- [x] Task 5a: `CompilationProbeService` unit tests pass; probe correctly identifies COMPILED / COMPILE_FAILED
- [x] Task 5: `IngestController` integration test passes; response includes `compilationProbe`; `curl` demo works
- [ ] Task 6: Frontend dev server starts; séance theme visible
- [ ] Task 7: File upload sends request and shows result / error
- [ ] Task 8: AST summary renders fields, methods, control flow
- [ ] Task 9: Pipeline stages advance and reset correctly
- [ ] Task 10: Sample file parses cleanly through the full UI
