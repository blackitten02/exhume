package io.exhume.parser;

import com.github.javaparser.Problem;
import com.github.javaparser.ast.CompilationUnit;
import java.util.List;

/**
 * Holds the result of a successful JavaParser run (FR-03).
 *
 * @param compilationUnit the parsed AST root
 * @param parseProblems parse errors (non-fatal ones only — a true error throws
 *     ParseFailureException)
 * @param warnings validation warnings about non-Java-1.4 constructs (e.g. generics, annotations)
 */
public record ParseOutcome(
    CompilationUnit compilationUnit, List<Problem> parseProblems, List<String> warnings) {}
