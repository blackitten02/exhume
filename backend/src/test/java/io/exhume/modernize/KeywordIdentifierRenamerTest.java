package io.exhume.modernize;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;

class KeywordIdentifierRenamerTest {

    private final KeywordIdentifierRenamer renamer =
        new KeywordIdentifierRenamer();

    @Test
    void renamesLocalVariableAndItsReference() {
        String source = """
            class Example {
                void test(int quantity) {
                    int enum = quantity;
                    System.out.println(enum);
                }
            }
            """;

        KeywordIdentifierRenamer.Result result = renamer.rename(source);

        assertThat(result.source()).contains("int enumValue = quantity;");
        assertThat(result.source()).contains("System.out.println(enumValue);");
        assertThat(result.changes()).hasSize(1);
        assertThat(result.skippedChanges()).isEmpty();
    }

    @Test
    void preservesCommentsAndStringLiterals() {
        String source = """
            class Example {
                void test(int quantity) {
                    // enum must remain in this comment
                    int enum = quantity;
                    String message = "enum";
                    System.out.println(enum + message);
                }
            }
            """;

        KeywordIdentifierRenamer.Result result = renamer.rename(source);

        assertThat(result.source()).contains("// enum must remain in this comment");
        assertThat(result.source()).contains("String message = \"enum\";");
        assertThat(result.source()).contains("System.out.println(enumValue + message);");
    }

    @Test
    void leavesUnrelatedSourceUnchanged() {
        String source = """
            class Example {
                void test() {
                    int count = 10;
                    System.out.println(count);
                }
            }
            """;

        KeywordIdentifierRenamer.Result result = renamer.rename(source);

        assertThat(result.source()).isEqualTo(source);
        assertThat(result.changes()).isEmpty();
        assertThat(result.skippedChanges()).hasSize(1);
    }

    @Test
    void skipsWhenMultipleEnumDeclarationsExist() {
        String source = """
            class Example {
                void test(int quantity) {
                    int enum = quantity;
                    {
                        int enum = 2;
                        System.out.println(enum);
                    }
                    System.out.println(enum);
                }
            }
            """;

        KeywordIdentifierRenamer.Result result = renamer.rename(source);

        assertThat(result.source()).isEqualTo(source);
        assertThat(result.changes()).isEmpty();
        assertThat(result.skippedChanges()).hasSize(1);
    }

    @Test
    void choosesAnotherNameWhenEnumValueAlreadyExists() {
        String source = """
            class Example {
                void test(int quantity) {
                    int enumValue = 1;
                    int enum = quantity;
                    System.out.println(enum + enumValue);
                }
            }
            """;

        KeywordIdentifierRenamer.Result result = renamer.rename(source);

        assertThat(result.source()).contains("int enumValue2 = quantity;");
        assertThat(result.source()).contains("System.out.println(enumValue2 + enumValue);");
    }

    @Test
    void modernizesLegacyInventorySample() throws Exception {
        Path sample = Path.of("..", "samples", "LegacyInventory",
            "LegacyInventory.java");

        assertThat(Files.exists(sample))
            .as("LegacyInventory sample should exist at %s", sample)
            .isTrue();

        String source = Files.readString(sample);
        KeywordIdentifierRenamer.Result result = renamer.rename(source);

        assertThat(result.source()).contains("int enumValue = quantity;");
        assertThat(result.source()).contains("new Item(name, enumValue)");
        assertThat(result.source()).contains("enum");
        assertThat(result.changes()).hasSize(1);
        assertThat(result.skippedChanges()).isEmpty();
    }
}