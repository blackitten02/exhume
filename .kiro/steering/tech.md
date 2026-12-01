# Tech Stack — EXHUME

## Languages & runtimes
- **Backend:** Java 21 (the pipeline runs on the same runtime it targets)
- **Frontend:** React + TypeScript (Vite for dev server and build)
- **Styling:** Tailwind CSS (easiest way to implement the séance dark theme without a large component library)

## Key libraries
| Concern | Library | Reason |
|---|---|---|
| Legacy Java parsing | [JavaParser](https://javaparser.org/) | Supports Java 1.0–25; configure with `LanguageLevel.JAVA_1_4` or `RAW` mode |
| LLM calls (spec + rewrite) | Provider-agnostic HTTP client (see below) | Keeps cost and provider flexible |
| Property-based testing | [jqwik](https://jqwik.net/) | JUnit 5 compatible; straightforward API |
| Differential testing | External process via `ProcessBuilder` | See constraint note below |
| Backend HTTP API | Spring Boot 3 | Familiar, convention-based; exposes pipeline as REST endpoints |
| Build | Maven (backend) + npm (frontend) | Conventional for Java; keeps the two halves separate |

## LLM provider strategy
The LLM integration is provider-agnostic. A `LlmClient` interface is defined in the backend; concrete
implementations are selected via configuration.

**Preferred provider: Ollama (local, free, no API key required)**
Ollama exposes an OpenAI-compatible REST API at `http://localhost:11434/v1`. It runs entirely on the
developer's machine; no internet access or API subscription is needed.

At startup, the backend checks whether Ollama is reachable before accepting LLM-dependent requests.
If Ollama is not running, the UI shows a clear warning and disables the LLM pipeline stages.

**Fallback provider: Groq (free tier, cloud)**
Groq offers a free-tier API that is OpenAI-compatible. Use this if Ollama is not available or the
local machine lacks sufficient RAM.

Both providers share the same `LlmClient` interface. The active provider is chosen via `.env`:
```
# Option A — Ollama (local, recommended)
LLM_PROVIDER_URL=http://localhost:11434/v1
LLM_API_KEY=ollama
LLM_MODEL=llama3.2

# Option B — Groq (cloud free tier)
LLM_PROVIDER_URL=https://api.groq.com/openai/v1
LLM_API_KEY=your_groq_key_here
LLM_MODEL=llama3-8b-8192
```

API keys are never hardcoded. The `.env` file is in `.gitignore`.

## ⚠️ Legacy Java compilation — investigated constraint

Java 1.4 source code **cannot use `--release 1.4`** with JDK 21 (the flag is not supported).
However, JDK 21's `javac` will often accept Java 1.4-era source directly, because:

- Java's grammar is largely backward-compatible at the source level
- Raw types, pre-generics collections, old-style `for` loops, and `System.out.println` all compile fine on JDK 21
- `assert` became a keyword in Java 1.4, so using it as an identifier will fail — but compliant Java 1.4 code doesn't do this
- `enum` became a keyword in Java 5, so Java 1.4 code using `enum` as a variable name will fail to compile on JDK 21

**Practical approach for differential testing:**
EXHUME attempts to compile the uploaded legacy source with JDK 21 using `javax.tools`. The outcome
determines which verification modes are available:

| Scenario | Available modes |
|---|---|
| Legacy source compiles and runs on JDK 21 | Differential testing (stdout/stderr/exit code comparison), golden-master, property-based |
| Legacy source does not compile on JDK 21 | Golden-master testing, property-based testing only |

The UI clearly labels which modes were used and why. Behavioural equivalence is **never claimed** unless
the original program was actually compiled and executed.

**Three distinct verification modes (implemented in a later spec):**
1. **Golden-master testing** — compare modern rewrite output against known expected outputs captured from legacy samples
2. **Property-based testing** — use jqwik to test behavioural invariants of the modern rewrite
3. **Differential testing** — only used when the legacy source compiles; runs both programs via `ProcessBuilder`, compares stdout, stderr, and exit code

Specification-based verification (where the LLM infers expected behaviour) is labelled separately and
never presented as proof of equivalence.

## Pipeline: two LLM calls
1. **Spec call** — sends the parsed AST summary + original source; returns structured requirements, design notes, and tasks
2. **Rewrite call** — sends the spec + original source; returns Java 21 source as a string

## Development conventions
- Java package root: `io.exhume`
- Java code style: Google Java Format (enforced by Maven plugin)
- TypeScript: strict mode on; ESLint + Prettier
- All environment secrets go in a `.env` file at repo root; `.env` is in `.gitignore`
- Backend runs on port **8080**; frontend dev server on port **5173**
- REST API base path: `/api/v1`

## Testing strategy
- Unit tests for each pipeline stage (parser, spec generator, rewriter, verifier)
- **Golden-master testing:** compare modern rewrite output against captured expected outputs from legacy samples
- **Property-based testing:** jqwik generates inputs; assertions verify behavioural invariants of the Java 21 rewrite
- **Differential testing:** only when the legacy source compiles with JDK 21; both programs run via `ProcessBuilder`; stdout, stderr, and exit code are compared
- Specification-based verification is labelled distinctly and never presented as proof of equivalence
- Frontend: no automated tests required for the hackathon demo

## CI / deployment
- Local-only for the hackathon; no CI pipeline required
- Production build: `mvn package` produces a fat JAR; `npm run build` produces a static bundle served by Spring Boot
