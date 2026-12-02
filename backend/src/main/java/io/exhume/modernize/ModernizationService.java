package io.exhume.modernize;

import io.exhume.parser.CompilationProbe;
import io.exhume.parser.CompilationProbeService;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;

@Service
public class ModernizationService {

    private final KeywordIdentifierRenamer keywordIdentifierRenamer;
    private final CompilationProbeService compilationProbeService;

    public ModernizationService(
            KeywordIdentifierRenamer keywordIdentifierRenamer,
            CompilationProbeService compilationProbeService) {
        this.keywordIdentifierRenamer =
            Objects.requireNonNull(keywordIdentifierRenamer);
        this.compilationProbeService =
            Objects.requireNonNull(compilationProbeService);
    }

    public ModernizationResult modernize(String source, String className) {
        Objects.requireNonNull(source, "source must not be null");
        Objects.requireNonNull(className, "className must not be null");

        CompilationProbe originalProbe =
            compilationProbeService.probe(source, className);

        KeywordIdentifierRenamer.Result renameResult =
            keywordIdentifierRenamer.rename(source);

        String modernizedSource = renameResult.source();

        CompilationProbe modernizedProbe =
            compilationProbeService.probe(modernizedSource, className);

        return new ModernizationResult(
            source,
            modernizedSource,
            renameResult.changes(),
            renameResult.skippedChanges(),
            originalProbe,
            modernizedProbe
        );
    }
}