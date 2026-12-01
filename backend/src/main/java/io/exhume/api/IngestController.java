package io.exhume.api;

import io.exhume.parser.AstExtractor;
import io.exhume.parser.ClassSummary;
import io.exhume.parser.CompilationProbe;
import io.exhume.parser.CompilationProbeService;
import io.exhume.parser.FileValidator;
import io.exhume.parser.LegacyJavaParser;
import io.exhume.parser.ParseFailureException;
import io.exhume.parser.ParseOutcome;
import io.exhume.parser.ParseResult;
import io.exhume.parser.ValidationException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * HTTP layer for the ingest pipeline stage (FR-01, FR-06).
 *
 * <p>Orchestration order: FileValidator → LegacyJavaParser → AstExtractor →
 * CompilationProbeService. No business logic lives here; each step delegates entirely to its
 * collaborator.
 */
@RestController
@RequestMapping("/api/v1")
public class IngestController {

  private final FileValidator fileValidator;
  private final LegacyJavaParser legacyJavaParser;
  private final AstExtractor astExtractor;
  private final CompilationProbeService compilationProbeService;

  public IngestController(
      FileValidator fileValidator,
      LegacyJavaParser legacyJavaParser,
      AstExtractor astExtractor,
      CompilationProbeService compilationProbeService) {
    this.fileValidator = fileValidator;
    this.legacyJavaParser = legacyJavaParser;
    this.astExtractor = astExtractor;
    this.compilationProbeService = compilationProbeService;
  }

  /**
   * Accepts a {@code .java} file, validates it, parses it, extracts the AST summary, and runs the
   * compilation probe.
   *
   * @param file the uploaded Java source file (multipart field name {@code "file"})
   * @return HTTP 200 with a {@link ParseResult} body, or HTTP 400/422 with an {@link ErrorResponse}
   */
  @PostMapping("/ingest")
  public ResponseEntity<?> ingest(@RequestParam("file") MultipartFile file) {

    // ── Step 1: validate ────────────────────────────────────────────────────
    try {
      fileValidator.validate(file);
    } catch (ValidationException e) {
      return ResponseEntity.status(HttpStatus.BAD_REQUEST)
          .body(new ErrorResponse("VALIDATION", e.getMessage(), ""));
    }

    // ── Step 2: read source text ─────────────────────────────────────────────
    String source;
    try {
      source = new String(file.getBytes(), StandardCharsets.UTF_8);
    } catch (IOException e) {
      return ResponseEntity.status(HttpStatus.BAD_REQUEST)
          .body(new ErrorResponse("VALIDATION", "Could not read file contents.", e.getMessage()));
    }

    // ── Step 3: parse ────────────────────────────────────────────────────────
    ParseOutcome parseOutcome;
    try {
      parseOutcome = legacyJavaParser.parse(source);
    } catch (ParseFailureException e) {
      return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
          .body(
              new ErrorResponse(
                  "PARSE", e.getMessage(), "line=" + e.getLine() + " col=" + e.getColumn()));
    }

    // ── Step 4: extract AST summary ──────────────────────────────────────────
    List<ClassSummary> classes = astExtractor.extract(parseOutcome.compilationUnit());

    // ── Step 5: compilation probe ────────────────────────────────────────────
    // Use the primary class name for the compilation unit name (probe only; not for execution)
    String primaryClassName = derivePrimaryClassName(classes, file.getOriginalFilename());
    CompilationProbe probe = compilationProbeService.probe(source, primaryClassName);

    // ── Assemble and return ──────────────────────────────────────────────────
    ParseResult result = new ParseResult(source, classes, parseOutcome.warnings(), probe);

    return ResponseEntity.ok(result);
  }

  /**
   * Derives a simple class name for the compilation probe's source file object. Uses the first
   * public class found in the AST, falling back to the filename stem.
   */
  private String derivePrimaryClassName(List<ClassSummary> classes, String filename) {
    // Prefer a class whose name matches the filename (Java convention for public classes)
    String stem = filenameWithoutExtension(filename);
    return classes.stream()
        .map(ClassSummary::name)
        .filter(name -> name.equals(stem))
        .findFirst()
        .or(() -> classes.stream().map(ClassSummary::name).findFirst())
        .orElse(stem != null ? stem : "Unknown");
  }

  private String filenameWithoutExtension(String filename) {
    if (filename == null) return null;
    int dot = filename.lastIndexOf('.');
    return dot > 0 ? filename.substring(0, dot) : filename;
  }
}
