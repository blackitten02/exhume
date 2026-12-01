package io.exhume.parser;

/** Counts of control-flow constructs found in a class body (FR-04). */
public record ControlFlowSummary(
    int forLoops,
    int whileLoops,
    int doWhileLoops,
    int ifStatements,
    int switchStatements,
    int tryCatchBlocks) {}
