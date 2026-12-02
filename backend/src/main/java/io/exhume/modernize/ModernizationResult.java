package io.exhume.modernize;

import io.exhume.parser.CompilationProbe;
import java.util.List;
import java.util.Objects;

public record ModernizationResult(
    String originalSource,
    String modernizedSource,
    List<ModernizationChange> changes,
    List<SkippedModernizationChange> skippedChanges,
    CompilationProbe originalCompilationProbe,
    CompilationProbe modernizedCompilationProbe
) {
    public ModernizationResult {
        Objects.requireNonNull(originalSource, "originalSource must not be null");
        Objects.requireNonNull(modernizedSource, "modernizedSource must not be null");
        changes = List.copyOf(changes);
        skippedChanges = List.copyOf(skippedChanges);
        Objects.requireNonNull(originalCompilationProbe, "originalCompilationProbe must not be null");
        Objects.requireNonNull(modernizedCompilationProbe, "modernizedCompilationProbe must not be null");
    }
}
