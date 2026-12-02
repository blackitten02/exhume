package io.exhume.modernize;

import com.github.javaparser.JavaParser;
import com.github.javaparser.ParserConfiguration;
import com.github.javaparser.ParserConfiguration.LanguageLevel;
import com.github.javaparser.ParseResult;
import com.github.javaparser.Position;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.Node;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.body.Parameter;
import com.github.javaparser.ast.body.TypeDeclaration;
import com.github.javaparser.ast.body.VariableDeclarator;
import com.github.javaparser.ast.expr.NameExpr;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.stmt.BlockStmt;
import com.github.javaparser.ast.stmt.Statement;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class KeywordIdentifierRenamer {

    public Result rename(String source) {
        ParserConfiguration configuration = new ParserConfiguration();
        configuration.setLanguageLevel(LanguageLevel.RAW);

        ParseResult<CompilationUnit> parseResult =
            new JavaParser(configuration).parse(source);

        if (!parseResult.isSuccessful() || parseResult.getResult().isEmpty()) {
            return skipped(
                source,
                "KEYWORD_RENAME",
                "Could not safely parse source for keyword renaming"
            );
        }

        CompilationUnit unit = parseResult.getResult().get();

        List<VariableDeclarator> declarations =
            unit.findAll(VariableDeclarator.class,
                variable -> variable.getNameAsString().equals("enum"));

        if (declarations.size() != 1) {
            return skipped(
                source,
                "KEYWORD_RENAME",
                "Expected exactly one supported local variable declaration named enum"
            );
        }

        VariableDeclarator declaration = declarations.get(0);

        MethodDeclaration method =
            declaration.findAncestor(MethodDeclaration.class).orElse(null);

        BlockStmt methodBody =
            method == null ? null : method.getBody().orElse(null);

        BlockStmt declaringBlock =
            declaration.findAncestor(BlockStmt.class).orElse(null);

        Statement declaringStatement =
            declaration.findAncestor(Statement.class).orElse(null);

        if (method == null
                || methodBody == null
                || declaringBlock == null
                || declaringBlock != methodBody
                || declaringStatement == null
                || declaringStatement.getParentNode().orElse(null) != methodBody) {
            return skipped(
                source,
                "KEYWORD_RENAME",
                "Declaration is not a direct local variable in a method body"
            );
        }

        boolean hasConflictingParameter =
            method.findAll(Parameter.class).stream()
                .anyMatch(parameter ->
                    parameter.getNameAsString().equals("enum"));

        if (hasConflictingParameter) {
            return skipped(
                source,
                "KEYWORD_RENAME",
                "A method parameter named enum makes the declaration ambiguous"
            );
        }

        List<NameExpr> references =
            method.findAll(NameExpr.class,
                expression -> expression.getNameAsString().equals("enum"));

        Position declarationPosition =
            declaration.getRange().orElseThrow().begin;

        for (NameExpr reference : references) {
            Statement referenceStatement =
                reference.findAncestor(Statement.class).orElse(null);

            Node current = reference;
            boolean unsupportedScope = false;

            while (current != null && current != methodBody) {
                if (current instanceof TypeDeclaration<?>
                        || (current instanceof ObjectCreationExpr creation
                            && creation.getAnonymousClassBody().isPresent())) {
                    unsupportedScope = true;
                    break;
                }

                current = current.getParentNode().orElse(null);
            }

            if (unsupportedScope
                    || referenceStatement == null
                    || referenceStatement.getParentNode().orElse(null) != methodBody) {
                return skipped(
                    source,
                    "KEYWORD_RENAME",
                    "An enum reference occurs inside a nested or unsupported scope"
                );
            }

            Position referencePosition =
                reference.getRange().orElseThrow().begin;

            if (!isAtOrAfter(referencePosition, declarationPosition)) {
                return skipped(
                    source,
                    "KEYWORD_RENAME",
                    "An enum reference occurs before the supported declaration"
                );
            }
        }

        String replacement = availableName(unit, "enumValue");

        declaration.setName(replacement);
        for (NameExpr reference : references) {
            reference.setName(replacement);
        }

        List<ModernizationChange> changes = new ArrayList<>();
        changes.add(new ModernizationChange(
            "KEYWORD_RENAME",
            "Renamed local variable enum to " + replacement
                + " and updated " + references.size() + " reference(s)",
            "line " + declarationPosition.line
        ));

        return new Result(unit.toString(), changes, List.of());
    }

    private boolean isAtOrAfter(Position candidate, Position reference) {
        return candidate.line > reference.line
            || (candidate.line == reference.line
                && candidate.column >= reference.column);
    }

    private String availableName(CompilationUnit unit, String baseName) {
        String candidate = baseName;
        int suffix = 2;

        while (true) {
            String currentCandidate = candidate;
            boolean alreadyUsed = unit.findAll(
                    com.github.javaparser.ast.expr.SimpleName.class)
                .stream()
                .anyMatch(name -> name.asString().equals(currentCandidate));

            if (!alreadyUsed) {
                break;
            }

            candidate = baseName + suffix;
            suffix++;
        }

        return candidate;
    }

    private Result skipped(String source, String type, String reason) {
        return new Result(
            source,
            List.of(),
            List.of(new SkippedModernizationChange(
                type,
                "Rename local variable enum",
                "unknown",
                reason
            ))
        );
    }

    public record Result(
        String source,
        List<ModernizationChange> changes,
        List<SkippedModernizationChange> skippedChanges
    ) {
        public Result {
            changes = List.copyOf(changes);
            skippedChanges = List.copyOf(skippedChanges);
        }
    }
}