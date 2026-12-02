package io.exhume.modernize;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.exhume.parser.CompilationProbe;
import io.exhume.parser.CompilationStatus;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ModernizationModelsTest {

    @Test
    void modernizationChangeStoresItsDetails() {
        ModernizationChange change = new ModernizationChange(
            "KEYWORD_RENAME",
            "Renamed enum to enumValue",
            "line 10"
        );

        assertThat(change.type()).isEqualTo("KEYWORD_RENAME");
        assertThat(change.description()).contains("enumValue");
        assertThat(change.location()).isEqualTo("line 10");
    }

    @Test
    void skippedChangeStoresItsReason() {
        SkippedModernizationChange skipped = new SkippedModernizationChange(
            "GENERIC_COLLECTION",
            "Modernize raw Vector",
            "line 5",
            "Element type could not be inferred safely"
        );

        assertThat(skipped.reason()).contains("could not be inferred");
    }

    @Test
    void modernizationResultPreservesSourceAndCopiesChangeLists() {
        List<ModernizationChange> changes = new ArrayList<>();
        changes.add(new ModernizationChange(
            "KEYWORD_RENAME",
            "Renamed enum to enumValue",
            "line 10"
        ));

        List<SkippedModernizationChange> skipped = new ArrayList<>();

        CompilationProbe originalProbe =
            new CompilationProbe(CompilationStatus.COMPILE_FAILED, List.of("Original error"));

        CompilationProbe modernizedProbe =
            new CompilationProbe(CompilationStatus.COMPILED, List.of());

        ModernizationResult result = new ModernizationResult(
            "original source",
            "modernized source",
            changes,
            skipped,
            originalProbe,
            modernizedProbe
        );

        changes.clear();

        assertThat(result.originalSource()).isEqualTo("original source");
        assertThat(result.modernizedSource()).isEqualTo("modernized source");
        assertThat(result.changes()).hasSize(1);
        assertThat(result.skippedChanges()).isEmpty();
        assertThat(result.originalCompilationProbe().status())
            .isEqualTo(CompilationStatus.COMPILE_FAILED);
        assertThat(result.modernizedCompilationProbe().status())
            .isEqualTo(CompilationStatus.COMPILED);
    }

    @Test
    void modernizationResultRejectsNullSource() {
        CompilationProbe probe =
            new CompilationProbe(CompilationStatus.COMPILED, List.of());

        assertThatThrownBy(() -> new ModernizationResult(
            null,
            "modernized",
            List.of(),
            List.of(),
            probe,
            probe
        )).isInstanceOf(NullPointerException.class);
    }
}
