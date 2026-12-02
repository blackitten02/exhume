package io.exhume.modernize;

public record SkippedModernizationChange(
    String type,
    String description,
    String location,
    String reason
) {}
