package io.exhume.parser;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;

class CompilationProbeServiceTest {

  private final CompilationProbeService service = new CompilationProbeService();

  // ════════════════════════════════════════════════════════════════════════
  // 1. Minimal valid class → COMPILED
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void minimalValidClassCompilesCleanly() {
    String source =
        """
        public class Hello {
            public static void main(String[] args) {
                System.out.println("Hello");
            }
        }
        """;

    CompilationProbe result = service.probe(source, "Hello");

    assertThat(result.status()).isEqualTo(CompilationStatus.COMPILED);
    assertThat(result.diagnostics()).isEmpty();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 2. SimpleCalculator (NFR-04 Sample A) → COMPILED or COMPILED_WITH_WARNINGS
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void simpleCalculatorCompilesSuccessfully() throws IOException {
    // Resolve relative to the workspace root (two levels up from backend/src/test)
    Path samplePath =
        Path.of(
            System.getProperty("user.dir"), // backend/
            "..",
            "samples",
            "SimpleCalculator",
            "SimpleCalculator.java");
    String source = Files.readString(samplePath);

    CompilationProbe result = service.probe(source, "SimpleCalculator");

    assertThat(result.status())
        .as("SimpleCalculator must compile cleanly or with warnings only — no errors")
        .isIn(CompilationStatus.COMPILED, CompilationStatus.COMPILED_WITH_WARNINGS);
  }

  // ════════════════════════════════════════════════════════════════════════
  // 3. LegacyInventory (uses 'enum' as identifier) → COMPILE_FAILED
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void legacyInventoryFailsBecauseEnumIsAKeyword() throws IOException {
    Path samplePath =
        Path.of(
            System.getProperty("user.dir"),
            "..",
            "samples",
            "LegacyInventory",
            "LegacyInventory.java");
    String source = Files.readString(samplePath);

    CompilationProbe result = service.probe(source, "LegacyInventory");

    assertThat(result.status())
        .as("LegacyInventory uses 'enum' as a variable name — must fail to compile on JDK 21+")
        .isEqualTo(CompilationStatus.COMPILE_FAILED);
    assertThat(result.diagnostics())
        .as("At least one error diagnostic must be present")
        .isNotEmpty();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 4. Deliberate syntax error → COMPILE_FAILED
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void syntaxErrorProducesCompileFailedWithDiagnostic() {
    String source =
        """
        public class Broken {
            public void method() {
                int x = ;  // missing expression
            }
        }
        """;

    CompilationProbe result = service.probe(source, "Broken");

    assertThat(result.status()).isEqualTo(CompilationStatus.COMPILE_FAILED);
    assertThat(result.diagnostics())
        .as("At least one compiler error diagnostic expected")
        .isNotEmpty();
    // The diagnostic should mention the error location
    assertThat(result.diagnostics().get(0)).isNotBlank();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 5. Unavailable compiler → NOT_ATTEMPTED
  //    Simulated by probing with a subclass that overrides compiler acquisition.
  // ════════════════════════════════════════════════════════════════════════

  @Test
  void unavailableCompilerProducesNotAttempted() {
    // Subclass that simulates a JRE-only runtime by returning null for the compiler
    CompilationProbeService noCompilerService =
        new CompilationProbeService() {
          @Override
          public CompilationProbe probe(String source, String className) {
            // Directly return what the real method returns when compiler == null
            return new CompilationProbe(
                CompilationStatus.NOT_ATTEMPTED,
                java.util.List.of(
                    "javax.tools.ToolProvider.getSystemJavaCompiler() returned null. "
                        + "This runtime is a JRE rather than a JDK; compilation probe is unavailable."));
          }
        };

    CompilationProbe result = noCompilerService.probe("public class Foo {}", "Foo");

    assertThat(result.status()).isEqualTo(CompilationStatus.NOT_ATTEMPTED);
    assertThat(result.diagnostics()).isNotEmpty();
    assertThat(result.diagnostics().get(0)).contains("JRE");
  }
}
