package io.exhume.parser;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.FileObject;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileObject;
import javax.tools.JavaFileObject.Kind;
import javax.tools.SimpleJavaFileObject;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;
import org.springframework.stereotype.Component;

/**
 * Compiles uploaded Java source entirely in-process using {@code javax.tools} (FR-05, Task 5a).
 *
 * <p>No temp files are written to disk and no child process is spawned. Compiled bytecode is
 * discarded immediately and <strong>never executed</strong>.
 *
 * <p>The probe runs after {@link AstExtractor} succeeds and its result is attached to the {@link
 * ParseResult} before the HTTP response is serialised.
 */
@Component
public class CompilationProbeService {

  /**
   * Attempts to compile {@code source} in-process.
   *
   * @param source the Java source text to compile
   * @param className the simple class name used as the compilation unit name (e.g. {@code "Hello"})
   * @return a {@link CompilationProbe}; never throws
   */
  public CompilationProbe probe(String source, String className) {
    JavaCompiler compiler;
    try {
      compiler = ToolProvider.getSystemJavaCompiler();
    } catch (Exception e) {
      return new CompilationProbe(
          CompilationStatus.NOT_ATTEMPTED,
          List.of("Could not obtain JavaCompiler: " + e.getMessage()));
    }

    if (compiler == null) {
      return new CompilationProbe(
          CompilationStatus.NOT_ATTEMPTED,
          List.of(
              "javax.tools.ToolProvider.getSystemJavaCompiler() returned null. "
                  + "This runtime is a JRE rather than a JDK; compilation probe is unavailable."));
    }

    DiagnosticCollector<JavaFileObject> diagnosticCollector = new DiagnosticCollector<>();

    try (StandardJavaFileManager standardFm =
            compiler.getStandardFileManager(diagnosticCollector, Locale.ROOT, null);
        InMemoryFileManager inMemFm = new InMemoryFileManager(standardFm)) {

      // Wrap source text as a JavaFileObject
      JavaFileObject sourceObject = new StringSourceObject(className, source);

      // Compile — no extra options; targeting the runtime's default release
      JavaCompiler.CompilationTask task =
          compiler.getTask(null, inMemFm, diagnosticCollector, null, null, List.of(sourceObject));

      boolean success = task.call();

      // Collect diagnostics
      List<String> errors = new ArrayList<>();
      List<String> warnings = new ArrayList<>();
      for (Diagnostic<? extends JavaFileObject> d : diagnosticCollector.getDiagnostics()) {
        String msg = formatDiagnostic(d);
        if (d.getKind() == Diagnostic.Kind.ERROR) {
          errors.add(msg);
        } else if (d.getKind() == Diagnostic.Kind.WARNING
            || d.getKind() == Diagnostic.Kind.MANDATORY_WARNING) {
          warnings.add(msg);
        }
        // NOTE and other kinds are silently dropped — not interesting for verification mode
        // selection
      }

      if (!success) {
        return new CompilationProbe(CompilationStatus.COMPILE_FAILED, errors);
      }
      if (!warnings.isEmpty()) {
        return new CompilationProbe(CompilationStatus.COMPILED_WITH_WARNINGS, warnings);
      }
      return new CompilationProbe(CompilationStatus.COMPILED, List.of());

    } catch (IOException e) {
      return new CompilationProbe(
          CompilationStatus.NOT_ATTEMPTED, List.of("FileManager error: " + e.getMessage()));
    } catch (Exception e) {
      return new CompilationProbe(
          CompilationStatus.NOT_ATTEMPTED,
          List.of("Unexpected error during probe: " + e.getMessage()));
    }
  }

  private String formatDiagnostic(Diagnostic<? extends JavaFileObject> d) {
    long line = d.getLineNumber();
    long col = d.getColumnNumber();
    String location = (line > 0) ? " (line " + line + ", column " + col + ")" : "";
    return d.getMessage(Locale.ROOT) + location;
  }

  // ── In-memory JavaFileObject for source input ────────────────────────────

  private static final class StringSourceObject extends SimpleJavaFileObject {

    private final String source;

    StringSourceObject(String className, String source) {
      super(
          URI.create("string:///" + className.replace('.', '/') + Kind.SOURCE.extension),
          Kind.SOURCE);
      this.source = source;
    }

    @Override
    public CharSequence getCharContent(boolean ignoreEncodingErrors) {
      return source;
    }
  }

  // ── In-memory JavaFileManager — bytecode written here, never to disk ─────

  private static final class InMemoryFileManager
      extends ForwardingJavaFileManager<StandardJavaFileManager> {

    InMemoryFileManager(StandardJavaFileManager delegate) {
      super(delegate);
    }

    @Override
    public JavaFileObject getJavaFileForOutput(
        Location location, String className, Kind kind, FileObject sibling) {
      // Return a sink that discards bytecode immediately
      return new DiscardingClassObject(className);
    }
  }

  private static final class DiscardingClassObject extends SimpleJavaFileObject {

    DiscardingClassObject(String className) {
      super(URI.create("mem:///" + className.replace('.', '/') + Kind.CLASS.extension), Kind.CLASS);
    }

    @Override
    public OutputStream openOutputStream() {
      // ByteArrayOutputStream in a local variable — goes out of scope immediately, GC'd
      return new ByteArrayOutputStream();
    }
  }
}
