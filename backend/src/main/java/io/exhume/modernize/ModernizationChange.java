package io.exhume.modernize;

public record ModernizationChange(
    String type,
    String description,
    String location
) {}
