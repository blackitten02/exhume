package io.exhume.parser;

import com.github.javaparser.JavaParser;
import com.github.javaparser.ParseResult;
import com.github.javaparser.ParserConfiguration;
import com.github.javaparser.ParserConfiguration.LanguageLevel;
import com.github.javaparser.Problem;
import com.github.javaparser.ast.CompilationUnit;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Wraps JavaParser to parse legacy Java source and collect Java-1.4 violations as warnings (FR-03).
 *
 * <p>Strategy: two-pass parsing.
 *
 * <ol>
 *   <li>First pass uses {@link LanguageLevel#RAW} (no grammar restrictions). If this fails, the
 *       source has a true syntax error; throw {@link ParseFailureException}.
 *   <li>Second pass uses {@link LanguageLevel#JAVA_1_4}. Any problems reported — whether or not
 *       this pass itself succeeds — are collected as non-fatal warnings (e.g. "Generics are not
 *       supported"). The AST from the first pass is what flows downstream.
 * </ol>
 *
 * <p>This satisfies AC-06: a file containing generics produces a usable AST from pass 1 and a
 * warning from pass 2, without blocking pipeline progress.
 */
@Component
public class LegacyJavaParser {

  /**
   * Parses {@code source} as Java source text and validates against Java 1.4 rules.
   *
   * @param source the full source text of the uploaded file
   * @return a {@link ParseOutcome} containing the AST and any 1.4 warnings
   * @throws ParseFailureException if the source has syntax errors that prevent AST construction
   */
  public ParseOutcome parse(String source) throws ParseFailureException {

    // ── Pass 1: permissive parse to get AST ──────────────────────────────────
    ParserConfiguration rawConfig = new ParserConfiguration();
    rawConfig.setLanguageLevel(LanguageLevel.RAW);
    JavaParser rawParser = new JavaParser(rawConfig);
    ParseResult<CompilationUnit> rawResult = rawParser.parse(source);

    if (!rawResult.isSuccessful() || rawResult.getResult().isEmpty()) {
      // True syntax error
      List<Problem> rawProblems = rawResult.getProblems();
      Problem first = rawProblems.isEmpty() ? null : rawProblems.get(0);
      int line = 0;
      int col = 0;
      String msg = "Parse failed";

      if (first != null) {
        msg = first.getMessage();
        if (first.getLocation().isPresent()) {
          var rangeOpt = first.getLocation().get().toRange();
          if (rangeOpt.isPresent()) {
            line = rangeOpt.get().begin.line;
            col = rangeOpt.get().begin.column;
          }
        }
      }
      throw new ParseFailureException(
          "Syntax error at line " + line + ", column " + col + ": " + msg, line, col);
    }

    CompilationUnit cu = rawResult.getResult().get();

    // ── Pass 2: Java 1.4 validation to collect warnings ──────────────────────
    List<String> warnings = new ArrayList<>();
    ParserConfiguration java14Config = new ParserConfiguration();
    java14Config.setLanguageLevel(LanguageLevel.JAVA_1_4);
    JavaParser java14Parser = new JavaParser(java14Config);
    ParseResult<CompilationUnit> java14Result = java14Parser.parse(source);

    // Collect all problems from the 1.4 parse as warnings (they may prevent the 1.4 parse
    // from succeeding, but that is fine — we already have a good AST from pass 1)
    for (Problem p : java14Result.getProblems()) {
      warnings.add(p.getMessage());
    }

    return new ParseOutcome(cu, java14Result.getProblems(), warnings);
  }
}
