package io.exhume.parser;

import static org.assertj.core.api.Assertions.assertThat;

import com.github.javaparser.JavaParser;
import com.github.javaparser.ParserConfiguration;
import com.github.javaparser.ParserConfiguration.LanguageLevel;
import com.github.javaparser.ast.CompilationUnit;
import java.util.List;
import org.junit.jupiter.api.Test;

class AstExtractorTest {

  private final AstExtractor extractor = new AstExtractor();

  /** Parse source with RAW level (same strategy as LegacyJavaParser pass 1). */
  private CompilationUnit parse(String source) {
    ParserConfiguration cfg = new ParserConfiguration();
    cfg.setLanguageLevel(LanguageLevel.RAW);
    return new JavaParser(cfg).parse(source).getResult().orElseThrow();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 1. Class with fields, methods, and a constructor
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void extractsFieldsMethodsAndConstructor() {
    String source =
        """
        import java.util.Vector;
        public class Calculator {
            private static int instanceCount = 0;
            private double value;
            public final String label;

            public Calculator(double initial, String label) {
                this.value = initial;
                this.label = label;
                instanceCount++;
            }

            public double getValue() {
                return value;
            }

            private static void reset() {
                instanceCount = 0;
            }

            protected double add(double x) {
                return value + x;
            }
        }
        """;

    List<ClassSummary> classes = extractor.extract(parse(source));

    assertThat(classes).hasSize(1);
    ClassSummary cls = classes.get(0);

    // Class identity
    assertThat(cls.name()).isEqualTo("Calculator");
    assertThat(cls.isInterface()).isFalse();
    assertThat(cls.superclass()).isNull();
    assertThat(cls.interfaces()).isEmpty();

    // Fields — 3 declared
    assertThat(cls.fields()).hasSize(3);

    FieldSummary instanceCount =
        cls.fields().stream()
            .filter(f -> f.name().equals("instanceCount"))
            .findFirst()
            .orElseThrow();
    assertThat(instanceCount.type()).isEqualTo("int");
    assertThat(instanceCount.accessModifier()).isEqualTo("private");
    assertThat(instanceCount.isStatic()).isTrue();
    assertThat(instanceCount.isFinal()).isFalse();

    FieldSummary value =
        cls.fields().stream().filter(f -> f.name().equals("value")).findFirst().orElseThrow();
    assertThat(value.type()).isEqualTo("double");
    assertThat(value.accessModifier()).isEqualTo("private");
    assertThat(value.isStatic()).isFalse();

    FieldSummary label =
        cls.fields().stream().filter(f -> f.name().equals("label")).findFirst().orElseThrow();
    assertThat(label.type()).isEqualTo("String");
    assertThat(label.isFinal()).isTrue();
    assertThat(label.accessModifier()).isEqualTo("public");

    // Constructor
    assertThat(cls.constructors()).hasSize(1);
    ConstructorSummary ctor = cls.constructors().get(0);
    assertThat(ctor.accessModifier()).isEqualTo("public");
    assertThat(ctor.parameters()).hasSize(2);
    assertThat(ctor.parameters().get(0).name()).isEqualTo("initial");
    assertThat(ctor.parameters().get(0).type()).isEqualTo("double");
    assertThat(ctor.parameters().get(1).name()).isEqualTo("label");
    assertThat(ctor.parameters().get(1).type()).isEqualTo("String");

    // Methods — 3 declared
    assertThat(cls.methods()).hasSize(3);

    MethodSummary getValue =
        cls.methods().stream().filter(m -> m.name().equals("getValue")).findFirst().orElseThrow();
    assertThat(getValue.returnType()).isEqualTo("double");
    assertThat(getValue.accessModifier()).isEqualTo("public");
    assertThat(getValue.isStatic()).isFalse();
    assertThat(getValue.parameters()).isEmpty();

    MethodSummary reset =
        cls.methods().stream().filter(m -> m.name().equals("reset")).findFirst().orElseThrow();
    assertThat(reset.accessModifier()).isEqualTo("private");
    assertThat(reset.isStatic()).isTrue();

    MethodSummary add =
        cls.methods().stream().filter(m -> m.name().equals("add")).findFirst().orElseThrow();
    assertThat(add.accessModifier()).isEqualTo("protected");
    assertThat(add.parameters()).hasSize(1);
    assertThat(add.parameters().get(0).name()).isEqualTo("x");
  }

  // ════════════════════════════════════════════════════════════════════════
  // 2. Class with control flow statements
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void countsControlFlowStatements() {
    String source =
        """
        public class ControlDemo {
            public void run() {
                for (int i = 0; i < 10; i++) {   // for loop
                    if (i % 2 == 0) {              // if statement
                        System.out.println(i);
                    }
                }

                int j = 0;
                while (j < 5) {                   // while loop
                    j++;
                }

                int k = 0;
                do {                              // do-while loop
                    k++;
                } while (k < 3);

                int x = 1;
                switch (x) {                      // switch statement
                    case 1: break;
                    default: break;
                }

                try {                             // try/catch block
                    int[] arr = new int[5];
                    arr[10] = 1;
                } catch (ArrayIndexOutOfBoundsException e) {
                    System.out.println("caught");
                }
            }
        }
        """;

    List<ClassSummary> classes = extractor.extract(parse(source));
    assertThat(classes).hasSize(1);

    ControlFlowSummary cf = classes.get(0).controlFlow();
    assertThat(cf.forLoops()).as("for loops").isEqualTo(1);
    assertThat(cf.whileLoops()).as("while loops").isEqualTo(1);
    assertThat(cf.doWhileLoops()).as("do-while loops").isEqualTo(1);
    assertThat(cf.ifStatements()).as("if statements").isEqualTo(1);
    assertThat(cf.switchStatements()).as("switch statements").isEqualTo(1);
    assertThat(cf.tryCatchBlocks()).as("try/catch blocks").isEqualTo(1);
  }

  @Test
  void controlFlowCountsAreZeroForEmptyClass() {
    String source = "public class Empty {}";

    List<ClassSummary> classes = extractor.extract(parse(source));
    ControlFlowSummary cf = classes.get(0).controlFlow();

    assertThat(cf.forLoops()).isZero();
    assertThat(cf.whileLoops()).isZero();
    assertThat(cf.doWhileLoops()).isZero();
    assertThat(cf.ifStatements()).isZero();
    assertThat(cf.switchStatements()).isZero();
    assertThat(cf.tryCatchBlocks()).isZero();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 3. Interface declaration
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void extractsInterfaceDeclaration() {
    String source =
        """
        public interface Printable {
            void print();
            String getLabel();
        }
        """;

    List<ClassSummary> classes = extractor.extract(parse(source));

    assertThat(classes).hasSize(1);
    ClassSummary iface = classes.get(0);

    assertThat(iface.name()).isEqualTo("Printable");
    assertThat(iface.isInterface()).isTrue();
    assertThat(iface.superclass()).isNull();
    assertThat(iface.interfaces()).isEmpty();
    assertThat(iface.fields()).isEmpty();
    assertThat(iface.constructors()).isEmpty();
    assertThat(iface.methods()).hasSize(2);
    assertThat(iface.methods())
        .extracting(MethodSummary::name)
        .containsExactlyInAnyOrder("print", "getLabel");
  }

  // ════════════════════════════════════════════════════════════════════════
  // 4. Inheritance — superclass and implemented interfaces
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void capturesSuperclassAndImplementedInterfaces() {
    String source =
        """
        public class Dog extends Animal implements Printable, Walkable {
            public void print() {}
            public void walk() {}
        }
        """;

    List<ClassSummary> classes = extractor.extract(parse(source));
    assertThat(classes).hasSize(1);

    ClassSummary cls = classes.get(0);
    assertThat(cls.superclass()).isEqualTo("Animal");
    assertThat(cls.interfaces()).containsExactlyInAnyOrder("Printable", "Walkable");
  }

  // ════════════════════════════════════════════════════════════════════════
  // 5. Multiple top-level types in one file (e.g. LegacyInventory pattern)
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void extractsMultipleTopLevelTypes() {
    String source =
        """
        class Helper {
            void assist() {}
        }

        public class Main {
            private Helper helper = new Helper();
            public void run() {
                helper.assist();
            }
        }
        """;

    List<ClassSummary> classes = extractor.extract(parse(source));

    assertThat(classes).hasSize(2);
    assertThat(classes).extracting(ClassSummary::name).containsExactlyInAnyOrder("Helper", "Main");
  }
}
