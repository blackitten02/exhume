# Product — EXHUME

## What it is
EXHUME takes dead Java 1.4-era console applications and resurrects them as modern Java 21 code.
It reverse-engineers a Kiro spec (requirements → design → tasks) from the legacy source, rewrites
the code in idiomatic Java 21, then proves the new code behaves identically to the original using
differential tests and property-based tests.

## Hackathon context
- Event: Kiroween 2026
- Category: Resurrection
- Deliverable: a working demo that ingests a legacy Java file and outputs a verified modern rewrite

## Target users
- Developers who have inherited old Java codebases and need to modernise them safely
- Hackathon judges evaluating the Resurrection category

## Core features
1. **Ingest** — accept a legacy Java source file (Java 1.4 style: no generics, no enhanced for, raw types, etc.)
2. **Reverse-spec** — produce a Kiro-style spec: requirements, design notes, and implementation tasks
3. **Rewrite** — generate a Java 21 replacement using modern idioms (records, streams, switch expressions, text blocks, etc.)
4. **Verify** — three distinct modes used where applicable:
   - *Golden-master testing:* compare modern output against captured expected outputs from the legacy sample
   - *Property-based testing:* jqwik invariants on the Java 21 rewrite
   - *Differential testing:* run original and rewrite side-by-side when the legacy code compiles on JDK 21; compare stdout, stderr, exit code
5. **Report** — show a side-by-side diff and a test-results summary in the UI; clearly label which verification modes were used and why

## UI theme
Spooky séance: dark background, candle/ghost motifs, "resurrection" framing for each pipeline stage.
The UI is for demo purposes; correctness of the pipeline takes priority over polish.

## Out of scope (for hackathon)
- Multi-file projects or build-system integration
- Java versions other than 1.4-era input / Java 21 output
- Authentication or user accounts
