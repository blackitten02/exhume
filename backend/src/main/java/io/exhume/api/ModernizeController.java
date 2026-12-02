package io.exhume.api;

import io.exhume.modernize.ModernizationService;
import io.exhume.parser.AstExtractor;
import io.exhume.parser.ClassSummary;
import io.exhume.parser.FileValidator;
import io.exhume.parser.LegacyJavaParser;
import io.exhume.parser.ParseFailureException;
import io.exhume.parser.ParseOutcome;
import io.exhume.parser.ValidationException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Objects;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
public class ModernizeController {

    private final FileValidator fileValidator;
    private final LegacyJavaParser legacyJavaParser;
    private final AstExtractor astExtractor;
    private final ModernizationService modernizationService;

    public ModernizeController(
            FileValidator fileValidator,
            LegacyJavaParser legacyJavaParser,
            AstExtractor astExtractor,
            ModernizationService modernizationService) {
        this.fileValidator = Objects.requireNonNull(fileValidator);
        this.legacyJavaParser = Objects.requireNonNull(legacyJavaParser);
        this.astExtractor = Objects.requireNonNull(astExtractor);
        this.modernizationService = Objects.requireNonNull(modernizationService);
    }

    @PostMapping("/modernize")
    public ResponseEntity<?> modernize(@RequestParam("file") MultipartFile file) {
        try {
            fileValidator.validate(file);
        } catch (ValidationException e) {
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("VALIDATION", e.getMessage(), ""));
        }

        final String source;
        try {
            source = new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse(
                            "VALIDATION",
                            "Could not read file contents.",
                            e.getMessage()));
        }

        final ParseOutcome parseOutcome;
        try {
            parseOutcome = legacyJavaParser.parse(source);
        } catch (ParseFailureException e) {
            return ResponseEntity.unprocessableEntity()
                    .body(new ErrorResponse(
                            "PARSE",
                            e.getMessage(),
                            "line=" + e.getLine() + " col=" + e.getColumn()));
        }

        List<ClassSummary> classes = astExtractor.extract(parseOutcome.compilationUnit());
        String primaryClassName =
                derivePrimaryClassName(classes, file.getOriginalFilename());

        return ResponseEntity.ok(
                modernizationService.modernize(source, primaryClassName));
    }

    private String derivePrimaryClassName(List<ClassSummary> classes, String filename) {
        String stem = filenameWithoutExtension(filename);
        return classes.stream()
                .map(ClassSummary::name)
                .filter(name -> name.equals(stem))
                .findFirst()
                .or(() -> classes.stream().map(ClassSummary::name).findFirst())
                .orElse(stem != null ? stem : "Unknown");
    }

    private String filenameWithoutExtension(String filename) {
        if (filename == null) {
            return null;
        }
        int dot = filename.lastIndexOf('.');
        return dot > 0 ? filename.substring(0, dot) : filename;
    }
}