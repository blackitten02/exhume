package io.exhume.parser;

/** Thrown when JavaParser cannot parse the uploaded source (FR-03). */
public class ParseFailureException extends Exception {

  private final int line;
  private final int column;

  public ParseFailureException(String message, int line, int column) {
    super(message);
    this.line = line;
    this.column = column;
  }

  public int getLine() {
    return line;
  }

  public int getColumn() {
    return column;
  }
}
