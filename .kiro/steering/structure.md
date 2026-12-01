# Folder Structure — EXHUME

## Top-level layout

```
exhume/
├── backend/                  # Java 21 / Spring Boot application
├── frontend/                 # React / TypeScript / Vite application
├── samples/                  # Legacy Java 1.4 sample files used for testing and demo
├── .kiro/                    # Kiro steering, specs, hooks
├── .env                      # Runtime secrets (gitignored)
├── .gitignore
└── README.md
```

## Backend (`backend/`)

```
backend/
├── src/
│   ├── main/
│   │   ├── java/io/exhume/
│   │   │   ├── ExhumeApplication.java      # Spring Boot entry point
│   │   │   ├── api/                        # REST controllers (one per pipeline stage)
│   │   │   ├── pipeline/                   # Orchestrates the full ingest→verify flow
│   │   │   ├── parser/                     # Wraps JavaParser; extracts structure from legacy code
│   │   │   ├── specgen/                    # Calls LLM to produce requirements, design, tasks
│   │   │   ├── rewriter/                   # Calls LLM to produce Java 21 rewrite
│   │   │   └── verifier/                   # Differential + property-based test runner
│   │   └── resources/
│   │       └── application.properties
│   └── test/
│       └── java/io/exhume/                 # Unit + integration tests mirroring main structure
└── pom.xml
```

**Package responsibilities:**
- `api` — HTTP layer only; no business logic
- `pipeline` — sequences the stages; holds the shared `ResurrectionJob` state object
- `parser` — produces a language-agnostic AST summary (plain Java records); no LLM calls
- `specgen` — takes the AST summary; returns a structured `Spec` record (requirements, design, tasks)
- `rewriter` — takes the `Spec` + original source; returns Java 21 source as a string
- `verifier` — compiles both versions in-memory, executes them, compares outputs

## Frontend (`frontend/`)

```
frontend/
├── src/
│   ├── main.tsx                # Vite entry point
│   ├── App.tsx                 # Root component; holds pipeline state
│   ├── components/
│   │   ├── Uploader.tsx        # File drop zone (legacy Java input)
│   │   ├── SpecViewer.tsx      # Displays generated requirements / design / tasks
│   │   ├── DiffViewer.tsx      # Side-by-side old vs new source
│   │   └── TestReport.tsx      # Differential + property-based test results
│   ├── api/                    # Typed fetch wrappers for backend REST endpoints
│   └── theme/                  # Tailwind config extensions (séance colour palette, fonts)
├── index.html
├── vite.config.ts
└── package.json
```

## Samples (`samples/`)
Small, self-contained legacy Java 1.4 console programs used to drive the demo.
Each sample lives in its own subfolder with a `README.md` describing what it does.

## `.kiro/`
```
.kiro/
├── steering/       # product.md, tech.md, structure.md (this file)
├── specs/          # One spec per major feature, created during development
└── settings/
    └── mcp.json    # GitHub MCP server config
```
