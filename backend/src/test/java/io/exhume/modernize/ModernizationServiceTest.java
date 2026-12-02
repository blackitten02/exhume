package io.exhume.modernize;

import static org.assertj.core.api.Assertions.assertThat;

import io.exhume.parser.CompilationProbeService;
import io.exhume.parser.CompilationStatus;
import org.junit.jupiter.api.Test;

class ModernizationServiceTest {

    private final ModernizationService service =
        new ModernizationService(
            new KeywordIdentifierRenamer(),
            new CompilationProbeService()
        );

    @Test
    void preservesOriginalAndReturnsModernizedSource() {
        String source = """
            class Example {
                void test() {
                    int enum = 10;
                    System.out.println(enum);
                }
            }
            """;

        ModernizationResult result = service.modernize(source, "Example");

        assertThat(result.originalSource()).isEqualTo(source);
        assertThat(result.modernizedSource())
            .contains("int enumValue = 10;")
            .contains("System.out.println(enumValue);");
        assertThat(result.changes()).hasSize(1);
        assertThat(result.skippedChanges()).isEmpty();
    }

    @Test
    void checksCompilationOfOriginalAndModernizedSource() {
        String source = """
            class Example {
                void test() {
                    int enum = 10;
                    System.out.println(enum);
                }
            }
            """;

        ModernizationResult result = service.modernize(source, "Example");

        assertThat(result.originalCompilationProbe().status())
            .isEqualTo(CompilationStatus.COMPILE_FAILED);
        assertThat(result.modernizedCompilationProbe().status())
            .isEqualTo(CompilationStatus.COMPILED);
    }

    @Test
    void returnsSkippedChangeWhenNoSupportedKeywordExists() {
        String source = """
            class Example {
                void test() {
                    int count = 10;
                    System.out.println(count);
                }
            }
            """;

        ModernizationResult result = service.modernize(source, "Example");

        assertThat(result.originalSource()).isEqualTo(source);
        assertThat(result.modernizedSource()).isEqualTo(source);
        assertThat(result.changes()).isEmpty();
        assertThat(result.skippedChanges()).hasSize(1);
        assertThat(result.originalCompilationProbe().status())
            .isEqualTo(CompilationStatus.COMPILED);
        assertThat(result.modernizedCompilationProbe().status())
            .isEqualTo(CompilationStatus.COMPILED);
    }
}