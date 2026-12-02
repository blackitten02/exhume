# Design — Spec 02: Modernize and Verify

## 1. Overview

Spec 02 adds a conservative modernization stage after the existing ingest pipeline.

Current pipeline:

Upload -> FileValidator -> LegacyJavaParser -> AstExtractor -> CompilationProbeService -> ParseResult

Target pipeline:

Upload -> FileValidator -> LegacyJavaParser -> AstExtractor -> Original Compilation Probe -> Modernization Service -> Modernized Compilation Probe -> Modernization Result -> Frontend

The original source is immutable throughout the process. Transformations operate on a separate representation and produce a separate output string.

## 2. Existing Architecture to Reuse

Backend package root: `io.exhume`

Existing relevant classes:

- `io.exhume.api.IngestController`
- `io.exhume.parser.FileValidator`
- `io.exhume.parser.LegacyJavaParser`
- `io.exhume.parser.AstExtractor`
- `io.exhume.parser.CompilationProbe`
- `io.exhume.parser.CompilationProbeService`
- `io.exhume.parser.ParseResult`

Existing API base path: `/api/v1`

Existing ingest endpoint: `POST /api/v1/ingest`

Existing frontend:

- `frontend/src/App.tsx`
- `frontend/src/api/types.ts`
- `frontend/src/components/Uploader.tsx`
- `frontend/src/components/AstSummaryPanel.tsx`

Reuse the existing validation, parsing, and compilation components. Avoid duplicating their logic.

Before implementation, inspect the actual project files and tests. Do not assume that a class or method exists merely because it is described in this design.

## 3. Backend Design

### 3.1 Suggested Package Structure

Add modernization classes under:

`backend/src/main/java/io/exhume/modernize/`

Suggested classes:

- `ModernizationService`: coordinates the transformations.
- `KeywordIdentifierRenamer`: handles supported keyword-conflicting identifiers.
- `GenericCollectionModernizer`: handles supported raw collection declarations.
- `ModernizationChange`: describes an applied change.
- `ModernizationResult`: response model containing original and modernized source and verification results.

Names may be adjusted to match existing project conventions, but responsibilities should remain separated.

### 3.2 Modernization Service

The service shall:

1. Receive the original source and parsed compilation unit.
2. Work on a separate AST or source representation.
3. Apply the supported keyword identifier rename.
4. Apply the supported generic collection transformation.
5. Record applied and skipped transformations.
6. Produce the modernized source string.
7. Return the result for compilation probing.

Do not mutate an AST that is still needed by the original ingest result. Use a fresh parse or a safe independent copy.

The implementation should use JavaParser AST operations rather than global text replacement. Global replacement could incorrectly alter comments, string literals, or unrelated identifiers.

### 3.3 Keyword Identifier Renaming

Initial supported keyword: `enum`.

Default replacement: `enumValue`.

The implementation must identify the declaration and references that belong to the same variable. It must not rename every `NameExpr` or `SimpleName` with matching text indiscriminately.

Use scope-aware resolution appropriate to the existing dependencies. If full symbol resolution is unavailable, implement a conservative, explicitly bounded approach for supported local-variable declarations and references.

If a safe association cannot be established, skip the rename and record the reason.

Do not change comments, string literals, method names, class names, or unrelated variables.

### 3.4 Generic Collection Modernization

Initial supported collection: `java.util.Vector`.

For the LegacyInventory sample:

- The field `private Vector items` is a raw collection.
- The constructor initializes it with `new Vector()`.
- The `addItem` method inserts `new Item(...)`.
- The `display` method retrieves elements and casts them to `Item`.

The intended result is:

- `Vector` becomes `Vector<Item>` in the relevant declaration.
- The constructor may become `new Vector<Item>()`, or use the appropriate diamond operator only if the configured Java source level supports it.
- The cast `(Item)` may be removed only after the generic type is safely established.

The implementation must inspect all relevant additions and usages before inferring the element type. Conflicting element types, unknown additions, or ambiguous declarations must cause the transformation to be skipped.

Do not apply this transformation to arbitrary collections or infer types from a single weak clue.

### 3.5 Compilation Verification

Use the existing `CompilationProbeService` and `CompilationProbe` model.

Run the probe on:

1. The original source.
2. The modernized source.

Use a suitable source filename/class name for each probe. Preserve the existing behaviour of the compilation probe.

Compilation is a compile-only check. Never execute uploaded code.

### 3.6 API Contract

Add:

`POST /api/v1/modernize`

Request:

- `multipart/form-data`
- Field name: `file`
- Value: uploaded `.java` file

Successful response: HTTP 200 with a `ModernizationResult`.

Suggested response fields:

- `originalSource`: string
- `modernizedSource`: string
- `changes`: array of applied transformation descriptions
- `skippedChanges`: array of skipped transformation descriptions and reasons
- `originalCompilationProbe`: existing compilation-probe shape
- `modernizedCompilationProbe`: existing compilation-probe shape

Each change entry should identify the transformation and provide a concise human-readable description. Add structured fields such as `type`, `description`, and `location` if they can be supplied reliably.

Error responses should follow the existing `ErrorResponse` convention. Reuse validation and parsing behaviour rather than creating a second, inconsistent implementation.

Do not change the existing `/api/v1/ingest` response contract unless a concrete compatibility requirement makes it necessary.

## 4. Frontend Design

### 4.1 Types

Extend `frontend/src/api/types.ts` with TypeScript interfaces matching the actual backend JSON response.

Suggested interfaces:

- `ModernizationChange`
- `ModernizationResult`

Keep existing `ParseResult` and related types intact.

### 4.2 API Request

Add a frontend API function for `POST /api/v1/modernize`.

Use `FormData` with the field name `file`. Follow the existing API request and error-handling conventions.

### 4.3 UI Flow

The intended user flow is:

1. User uploads a Java file.
2. The existing ingest pipeline runs.
3. The modernization request runs on the same uploaded file.
4. The result view displays original and modernized source.
5. The user can inspect applied changes, skipped changes, and compilation results.
6. The user can return to the upload screen.

Avoid building a large editor or introducing a new UI framework. A simple readable before/after source display is sufficient for the prototype.

### 4.4 Honest Status Reporting

Display original and modernized compilation statuses separately.

A modernized source that fails compilation must be clearly labelled as not compiling. Do not display a successful verification message merely because transformations were applied.

Do not claim behavioural equivalence. This specification implements compilation verification, not proof of semantic equivalence.

## 5. Testing Strategy

### Backend Unit Tests

Keyword renamer:

- Renames a supported `enum` local variable declaration.
- Renames references belonging to that declaration.
- Does not alter comments containing `enum`.
- Does not alter string literals containing `enum`.
- Does not rename unrelated identifiers.
- Skips ambiguous or unsupported cases safely.

Generic collection modernizer:

- Converts the LegacyInventory raw `Vector` to `Vector<Item>` when inference is safe.
- Removes the compatible cast only when safe.
- Leaves a raw collection unchanged when its element type cannot be inferred.
- Leaves conflicting or ambiguous collection usage unchanged.
- Does not alter unrelated collections.

Modernization service:

- Preserves the original source.
- Returns a separate modernized source.
- Records applied and skipped changes.
- Handles a source that requires no transformations.
- Does not lose parser or compilation diagnostics.

API tests:

- Successful modernization request.
- Invalid file validation.
- Malformed Java source.
- Modernized compilation failure is reported in the response rather than hidden.

### Frontend Verification

- TypeScript compilation succeeds.
- Production build succeeds.
- Before/after source is visible.
- Changes and skipped changes are visible.
- Both compilation results are visible.
- Start Over returns to the upload stage.

## 6. Safety and Constraints

- Never execute uploaded code.
- Never overwrite the original source.
- Never use unrestricted string replacement for AST transformations.
- Never guess a generic type.
- Never claim behavioural equivalence without a separate equivalence test.
- Keep the implementation small and focused on the two agreed transformations.
- Do not add loop modernization, streams, records, or unrelated refactoring in this specification.
