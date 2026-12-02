// Types mirroring the backend JSON contract (design.md § API Contract)

export interface ParameterSummary {
  name: string
  type: string
}

export interface FieldSummary {
  name: string
  type: string
  accessModifier: string
  isStatic: boolean
  isFinal: boolean
}

export interface MethodSummary {
  name: string
  returnType: string
  parameters: ParameterSummary[]
  accessModifier: string
  isStatic: boolean
}

export interface ConstructorSummary {
  parameters: ParameterSummary[]
  accessModifier: string
}

export interface ControlFlowSummary {
  forLoops: number
  whileLoops: number
  doWhileLoops: number
  ifStatements: number
  switchStatements: number
  tryCatchBlocks: number
}

export interface ClassSummary {
  name: string
  isInterface: boolean
  superclass: string | null
  interfaces: string[]
  fields: FieldSummary[]
  methods: MethodSummary[]
  constructors: ConstructorSummary[]
  controlFlow: ControlFlowSummary
}

export type CompilationStatus =
  | 'COMPILED'
  | 'COMPILED_WITH_WARNINGS'
  | 'COMPILE_FAILED'
  | 'NOT_ATTEMPTED'

export interface CompilationProbe {
  status: CompilationStatus
  diagnostics: string[]
}

export interface ParseResult {
  originalSource: string
  classes: ClassSummary[]
  warnings: string[]
  compilationProbe: CompilationProbe
}

export interface ErrorResponse {
  stage: string
  message: string
  detail: string
}

// Mirrors ModernizationChange.java
export interface ModernizationChange {
  type: string
  description: string
  location: string
}

// Mirrors SkippedModernizationChange.java
export interface SkippedModernizationChange {
  type: string
  description: string
  location: string
  reason: string
}

// Mirrors ModernizationResult.java
export interface ModernizationResult {
  originalSource: string
  modernizedSource: string
  changes: ModernizationChange[]
  skippedChanges: SkippedModernizationChange[]
  originalCompilationProbe: CompilationProbe
  modernizedCompilationProbe: CompilationProbe
}
