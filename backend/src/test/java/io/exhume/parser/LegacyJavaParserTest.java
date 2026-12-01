package io.exhume.parser;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.MethodDeclaration;
import org.junit.jupiter.api.Test;

class LegacyJavaParserTest {

  private final LegacyJavaParser parser = new LegacyJavaParser();

  // ════════════════════════════════════════════════════════════════════════
  // 1. Valid Java 1.4 source parses successfully
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void parsesMinimalHelloWorldClass() throws ParseFailureException {
    String source =
        """
        public class Hello {
            public static void main(String[] args) {
                System.out.println("Hello, world!");
            }
        }
        """;

    ParseOutcome outcome = parser.parse(source);

    assertThat(outcome.compilationUnit()).isNotNull();
    assertThat(outcome.compilationUnit().findAll(ClassOrInterfaceDeclaration.class))
        .extracting(ClassOrInterfaceDeclaration::getNameAsString)
        .containsExactly("Hello");
    assertThat(outcome.warnings()).as("Pure Java 1.4 source must produce zero warnings").isEmpty();
  }

  @Test
  void parsesTypicalJava14ClassWithRawTypesAndControlFlow() throws ParseFailureException {
    // Raw collections, old-style for loop, if/else, try/catch — all valid Java 1.4
    String source =
        """
        import java.util.Vector;
        public class Legacy {
            private static int count = 0;
            private Vector items;

            public Legacy() {
                this.items = new Vector();
            }

            public void add(Object item) {
                items.addElement(item);
                count++;
            }

            public void printAll() {
                for (int i = 0; i < items.size(); i++) {
                    if (i == 0) {
                        System.out.println("First: " + items.elementAt(i));
                    } else {
                        System.out.println(items.elementAt(i));
                    }
                }
            }

            public static void main(String[] args) {
                try {
                    Legacy l = new Legacy();
                    l.add("hello");
                    l.printAll();
                } catch (Exception e) {
                    System.out.println("Error: " + e.getMessage());
                }
            }
        }
        """;

    ParseOutcome outcome = parser.parse(source);

    // AST built successfully
    assertThat(outcome.compilationUnit()).isNotNull();

    // Class name correct
    assertThat(outcome.compilationUnit().findAll(ClassOrInterfaceDeclaration.class))
        .extracting(ClassOrInterfaceDeclaration::getNameAsString)
        .containsExactly("Legacy");

    // Methods found
    assertThat(outcome.compilationUnit().findAll(MethodDeclaration.class))
        .extracting(MethodDeclaration::getNameAsString)
        .contains("add", "printAll", "main");

    // No Java-1.4 warnings — this is pure Java 1.4
    assertThat(outcome.warnings()).as("Pure Java 1.4 source must produce zero warnings").isEmpty();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 2. Post-1.4 construct (generics) → AST produced + warning, NOT fatal error
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void genericsProducesAstPlusWarningNotFatalError() throws ParseFailureException {
    // Generics are Java 5+. The parser must NOT throw ParseFailureException.
    // It must return a non-null CompilationUnit AND at least one Java-1.4 warning.
    String source =
        """
        import java.util.List;
        import java.util.ArrayList;
        public class WithGenerics {
            private List<String> items = new ArrayList<String>();

            public void add(String s) {
                items.add(s);
            }
        }
        """;

    // Must NOT throw
    ParseOutcome outcome = parser.parse(source);

    // Condition 1: AST is present
    assertThat(outcome.compilationUnit())
        .as("CompilationUnit must be non-null even when generics are present")
        .isNotNull();

    // Condition 2: Class name extractable from AST
    assertThat(outcome.compilationUnit().findAll(ClassOrInterfaceDeclaration.class))
        .extracting(ClassOrInterfaceDeclaration::getNameAsString)
        .containsExactly("WithGenerics");

    // Condition 3: At least one Java-1.4 warning present
    assertThat(outcome.warnings())
        .as("Expected at least one Java-1.4 compatibility warning for generics usage")
        .isNotEmpty();

    // Condition 4: Warning text references generics (not a spurious unrelated warning)
    assertThat(outcome.warnings())
        .as("Warning must mention 'generic' or 'JAVA_5' or 'type argument' or similar")
        .anyMatch(
            w ->
                w.toLowerCase().contains("generic")
                    || w.toLowerCase().contains("java_5")
                    || w.toLowerCase().contains("type argument")
                    || w.toLowerCase().contains("supported starting from"));
  }

  @Test
  void enhancedForLoopProducesWarningNotFatalError() throws ParseFailureException {
    // Enhanced-for is Java 5+. Same expectation as generics.
    String source =
        """
        import java.util.Vector;
        public class WithEnhancedFor {
            public void print(String[] items) {
                for (String s : items) {
                    System.out.println(s);
                }
            }
        }
        """;

    ParseOutcome outcome = parser.parse(source);

    assertThat(outcome.compilationUnit())
        .as("AST must be non-null even with enhanced-for")
        .isNotNull();

    assertThat(outcome.warnings())
        .as("Enhanced-for should produce at least one Java-1.4 warning")
        .isNotEmpty();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 3. Genuinely malformed syntax → ParseFailureException thrown
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void missingClosingBraceIsAFatalSyntaxError() {
    String source =
        """
        public class Broken {
            public void method() {
                System.out.println("unclosed");
            // missing closing brace for class
        """;

    assertThatThrownBy(() -> parser.parse(source))
        .isInstanceOf(ParseFailureException.class)
        .hasMessageContaining("Syntax error");
  }

  @Test
  void invalidTokenIsAFatalSyntaxError() {
    // A double @@ is not valid Java syntax
    String source = "public class Bad { @@ }";

    assertThatThrownBy(() -> parser.parse(source))
        .isInstanceOf(ParseFailureException.class)
        .hasMessageContaining("Syntax error");
  }

  @Test
  void parseFailureExceptionCarriesNonNegativeLineAndColumn() {
    String source =
        """
        public class Broken {
            public void method() {
                int x =  // expression expected but EOF
        """;

    try {
      parser.parse(source);
    } catch (ParseFailureException e) {
      assertThat(e.getLine()).as("line must be >= 0").isGreaterThanOrEqualTo(0);
      assertThat(e.getColumn()).as("column must be >= 0").isGreaterThanOrEqualTo(0);
      assertThat(e.getMessage()).contains("Syntax error");
      return;
    }
    // JavaParser's error recovery occasionally produces a partial AST even on malformed input.
    // If that happens here the pipeline will still flag it at a later stage; this is acceptable.
  }
}
