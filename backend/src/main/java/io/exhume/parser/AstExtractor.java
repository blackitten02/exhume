package io.exhume.parser;

import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.ConstructorDeclaration;
import com.github.javaparser.ast.body.FieldDeclaration;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.body.VariableDeclarator;
import com.github.javaparser.ast.stmt.DoStmt;
import com.github.javaparser.ast.stmt.ForEachStmt;
import com.github.javaparser.ast.stmt.ForStmt;
import com.github.javaparser.ast.stmt.IfStmt;
import com.github.javaparser.ast.stmt.SwitchStmt;
import com.github.javaparser.ast.stmt.TryStmt;
import com.github.javaparser.ast.stmt.WhileStmt;
import com.github.javaparser.ast.visitor.VoidVisitorAdapter;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Walks a JavaParser {@link CompilationUnit} and produces a list of {@link ClassSummary} records
 * (FR-04).
 *
 * <p>Only top-level type declarations are processed. Nested/anonymous classes are intentionally
 * excluded — legacy Java 1.4 demos are single-file, single-class programs.
 *
 * <p>Type names are taken as written in source; no cross-file symbol resolution is performed
 * (NFR-01).
 */
@Component
public class AstExtractor {

  /**
   * Extracts all top-level type summaries from {@code cu}.
   *
   * @return a list of {@link ClassSummary}; never null, may be empty for a CU with no types
   */
  public List<ClassSummary> extract(CompilationUnit cu) {
    List<ClassSummary> results = new ArrayList<>();

    // Walk only direct children of the CompilationUnit to stay top-level
    cu.getTypes()
        .forEach(
            type -> {
              if (type instanceof ClassOrInterfaceDeclaration decl) {
                results.add(extractClass(decl));
              }
              // EnumDeclaration, AnnotationDeclaration etc. are post-1.4; skip silently
            });

    return results;
  }

  // ── Class / interface ────────────────────────────────────────────────────

  private ClassSummary extractClass(ClassOrInterfaceDeclaration decl) {
    String name = decl.getNameAsString();
    boolean isInterface = decl.isInterface();

    // Superclass (classes only; null for interfaces and classes with no explicit extends)
    String superclass = null;
    if (!isInterface && !decl.getExtendedTypes().isEmpty()) {
      superclass = decl.getExtendedTypes().get(0).getNameAsString();
    }

    // Implemented interfaces
    List<String> interfaces =
        decl.getImplementedTypes().stream().map(t -> t.getNameAsString()).toList();

    // Members — visit only direct members (not nested class members)
    List<FieldSummary> fields = new ArrayList<>();
    List<MethodSummary> methods = new ArrayList<>();
    List<ConstructorSummary> constructors = new ArrayList<>();

    decl.getMembers()
        .forEach(
            member -> {
              if (member instanceof FieldDeclaration fd) {
                fields.addAll(extractFields(fd));
              } else if (member instanceof MethodDeclaration md) {
                methods.add(extractMethod(md));
              } else if (member instanceof ConstructorDeclaration cd) {
                constructors.add(extractConstructor(cd));
              }
            });

    // Control flow — count statements anywhere inside this class (including method bodies)
    ControlFlowSummary controlFlow = countControlFlow(decl);

    return new ClassSummary(
        name, isInterface, superclass, interfaces, fields, methods, constructors, controlFlow);
  }

  // ── Fields ───────────────────────────────────────────────────────────────

  /**
   * A single {@code FieldDeclaration} may declare multiple variables ({@code int a, b, c;}). We
   * emit one {@link FieldSummary} per variable.
   */
  private List<FieldSummary> extractFields(FieldDeclaration fd) {
    String accessModifier = fd.getAccessSpecifier().asString();
    boolean isStatic = fd.isStatic();
    boolean isFinal = fd.isFinal();
    // Type is on the declaration, shared by all declarators
    String type = fd.getElementType().asString();

    List<FieldSummary> summaries = new ArrayList<>();
    for (VariableDeclarator vd : fd.getVariables()) {
      // Array dimensions may be on the variable name (e.g. String[] args or String args[])
      String fullType =
          type + "[]".repeat(vd.getType().getArrayLevel() - fd.getElementType().getArrayLevel());
      if (fullType.isBlank()) fullType = type;
      summaries.add(
          new FieldSummary(
              vd.getNameAsString(),
              fullType.isBlank() ? type : fullType,
              accessModifier,
              isStatic,
              isFinal));
    }
    return summaries;
  }

  // ── Methods ──────────────────────────────────────────────────────────────

  private MethodSummary extractMethod(MethodDeclaration md) {
    String name = md.getNameAsString();
    String returnType = md.getType().asString();
    String accessModifier = md.getAccessSpecifier().asString();
    boolean isStatic = md.isStatic();
    List<ParameterSummary> parameters = extractParameters(md.getParameters());
    return new MethodSummary(name, returnType, parameters, accessModifier, isStatic);
  }

  // ── Constructors ─────────────────────────────────────────────────────────

  private ConstructorSummary extractConstructor(ConstructorDeclaration cd) {
    String accessModifier = cd.getAccessSpecifier().asString();
    List<ParameterSummary> parameters = extractParameters(cd.getParameters());
    return new ConstructorSummary(parameters, accessModifier);
  }

  // ── Parameters ───────────────────────────────────────────────────────────

  private List<ParameterSummary> extractParameters(
      com.github.javaparser.ast.NodeList<com.github.javaparser.ast.body.Parameter> params) {
    return params.stream()
        .map(p -> new ParameterSummary(p.getNameAsString(), p.getType().asString()))
        .toList();
  }

  // ── Control flow ─────────────────────────────────────────────────────────

  private ControlFlowSummary countControlFlow(ClassOrInterfaceDeclaration decl) {
    int[] counts = new int[6]; // for, while, doWhile, if, switch, tryCatch

    decl.accept(
        new VoidVisitorAdapter<Void>() {
          @Override
          public void visit(ForStmt n, Void arg) {
            counts[0]++;
            super.visit(n, arg);
          }

          @Override
          public void visit(ForEachStmt n, Void arg) {
            // Enhanced-for is Java 5+, but if the AST contains one (via RAW parse), count it
            counts[0]++;
            super.visit(n, arg);
          }

          @Override
          public void visit(WhileStmt n, Void arg) {
            counts[1]++;
            super.visit(n, arg);
          }

          @Override
          public void visit(DoStmt n, Void arg) {
            counts[2]++;
            super.visit(n, arg);
          }

          @Override
          public void visit(IfStmt n, Void arg) {
            counts[3]++;
            super.visit(n, arg);
          }

          @Override
          public void visit(SwitchStmt n, Void arg) {
            counts[4]++;
            super.visit(n, arg);
          }

          @Override
          public void visit(TryStmt n, Void arg) {
            counts[5]++;
            super.visit(n, arg);
          }
        },
        null);

    return new ControlFlowSummary(counts[0], counts[1], counts[2], counts[3], counts[4], counts[5]);
  }
}
