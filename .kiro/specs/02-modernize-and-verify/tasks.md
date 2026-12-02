# Tasks — Spec 02: Modernize and Verify

Implement tasks in order. Complete and test one task before starting the next. Inspect existing files before changing them. Keep changes limited to this specification.

## Task 1: Modernization Models and Service Skeleton

- [ ] Inspect the existing backend package structure, parser classes, compilation probe, controller, and test conventions.
- [ ] Create the modernization result and change models.
- [ ] Create the modernization service skeleton.
- [ ] Keep the original `ParseResult` and `/api/v1/ingest` contract unchanged.
- [ ] Add focused tests for the new models and service skeleton.
- [ ] Run the backend test suite.

**Expected outcome:** The backend has a clean foundation for modernization without changing existing ingest behaviour.

## Task 2: Keyword Identifier Renamer

- [ ] Implement the conservative renaming of supported `enum` variable identifiers to `enumValue`.
- [ ] Rename the declaration and references belonging to that variable.
- [ ] Ensure comments and string literals are unchanged.
- [ ] Ensure unrelated identifiers are unchanged.
- [ ] Skip ambiguous or unsupported cases and record the reason.
- [ ] Add unit tests for successful, unrelated, and skipped cases.
- [ ] Run the backend test suite.

**Expected outcome:** The supported keyword identifier is renamed consistently and safely.

## Task 3: Generic Collection Modernizer

- [ ] Implement raw `Vector` detection and safe element-type inference.
- [ ] Support the LegacyInventory `Vector<Item>` case.
- [ ] Update the relevant declaration and constructor expression consistently.
- [ ] Remove a compatible cast only when the generic type makes it demonstrably redundant.
- [ ] Skip collections with unknown, conflicting, or ambiguous element types.
- [ ] Record applied and skipped transformations.
- [ ] Add unit tests for successful inference and unsafe inference.
- [ ] Run the backend test suite.

**Expected outcome:** The LegacyInventory raw collection can be modernized to a typed collection without guessing.

## Task 4: Modernization Orchestration and Compilation Verification

- [ ] Implement the modernization service orchestration.
- [ ] Preserve the exact original source.
- [ ] Apply the keyword renamer and generic collection modernizer to a separate representation.
- [ ] Collect applied and skipped changes.
- [ ] Run the existing compilation probe on the original source.
- [ ] Run the existing compilation probe on the modernized source.
- [ ] Return both compilation results.
- [ ] Add tests for the full service flow, including a source that needs no changes.
- [ ] Run the backend test suite.

**Expected outcome:** A complete backend modernization result is produced, with separate original and modernized compilation outcomes.

## Task 5: Modernization API Endpoint

- [ ] Add `POST /api/v1/modernize` to the existing API layer or a dedicated controller, following current project conventions.
- [ ] Accept multipart field `file`.
- [ ] Reuse the existing file validator and parser.
- [ ] Return the modernization result on success.
- [ ] Return validation and parsing errors using the existing error-response conventions.
- [ ] Add controller tests for success, invalid upload, and malformed Java.
- [ ] Confirm `/api/v1/ingest` still works and its response contract is unchanged.
- [ ] Run the backend test suite.

**Expected outcome:** The frontend or another client can request modernization through the new endpoint.

## Task 6: Frontend Types and API Integration

- [ ] Add TypeScript types for the modernization response and change entries.
- [ ] Add an API function that sends the uploaded file to `/api/v1/modernize`.
- [ ] Use multipart `FormData` with the field name `file`.
- [ ] Follow existing API error-handling conventions.
- [ ] Confirm existing ingest types and behaviour remain intact.
- [ ] Run the frontend production build.

**Expected outcome:** The frontend can call the modernization endpoint with correctly typed responses.

## Task 7: Before/After Results UI

- [ ] Integrate the modernization request into the existing upload flow.
- [ ] Display the original source and modernized source separately.
- [ ] Display applied transformations.
- [ ] Display skipped transformations and their reasons.
- [ ] Display original and modernized compilation statuses and diagnostics.
- [ ] Clearly label compilation failures.
- [ ] Provide a working Start Over action.
- [ ] Keep the current EXHUME visual style.
- [ ] Run the frontend production build.

**Expected outcome:** A user can upload a legacy Java file and inspect the before/after modernization result.

## Task 8: End-to-End Verification

- [ ] Run the complete backend test suite.
- [ ] Run the frontend production build.
- [ ] Start the backend and frontend.
- [ ] Upload `samples/LegacyInventory/LegacyInventory.java`.
- [ ] Confirm the original source is displayed unchanged.
- [ ] Confirm `enum` is renamed consistently in the modernized source.
- [ ] Confirm the raw `Vector` is converted to `Vector<Item>` when inference succeeds.
- [ ] Confirm the modernized compilation result is displayed accurately.
- [ ] Upload `samples/HelloLegacy.java` and verify the no-change or minimal-change path.
- [ ] Upload malformed Java and confirm the error is displayed.
- [ ] Confirm that no uploaded program is executed.
- [ ] Record any remaining limitations honestly.

**Expected outcome:** The two supported modernization transformations work in the running prototype, and the results are visible to the user.
