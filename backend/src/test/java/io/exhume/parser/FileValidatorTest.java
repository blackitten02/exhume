package io.exhume.parser;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class FileValidatorTest {

  private final FileValidator validator = new FileValidator();

  // ── Happy path ────────────────────────────────────────────────────────────

  @Test
  void acceptsValidJavaFile() {
    var file =
        new MockMultipartFile(
            "file", "Hello.java", "text/plain", "public class Hello {}".getBytes());

    assertThatCode(() -> validator.validate(file)).doesNotThrowAnyException();
  }

  // ── Extension checks ──────────────────────────────────────────────────────

  @Test
  void rejectsNonJavaExtension() {
    var file =
        new MockMultipartFile(
            "file", "Hello.txt", "text/plain", "public class Hello {}".getBytes());

    assertThatThrownBy(() -> validator.validate(file))
        .isInstanceOf(ValidationException.class)
        .hasMessageContaining("Only .java files are accepted");
  }

  @Test
  void rejectsNoExtension() {
    var file =
        new MockMultipartFile("file", "Hello", "text/plain", "public class Hello {}".getBytes());

    assertThatThrownBy(() -> validator.validate(file))
        .isInstanceOf(ValidationException.class)
        .hasMessageContaining("Only .java files are accepted");
  }

  @Test
  void rejectsNullFilename() {
    var file =
        new MockMultipartFile("file", null, "text/plain", "public class Hello {}".getBytes());

    assertThatThrownBy(() -> validator.validate(file))
        .isInstanceOf(ValidationException.class)
        .hasMessageContaining("Only .java files are accepted");
  }

  // ── Size checks ───────────────────────────────────────────────────────────

  @Test
  void rejectsFileOver100Kb() {
    byte[] big = new byte[100 * 1024 + 1];
    java.util.Arrays.fill(big, (byte) 'x');
    var file = new MockMultipartFile("file", "Big.java", "text/plain", big);

    assertThatThrownBy(() -> validator.validate(file))
        .isInstanceOf(ValidationException.class)
        .hasMessageContaining("100 KB size limit");
  }

  @Test
  void acceptsFileExactlyAt100Kb() {
    byte[] exact = new byte[100 * 1024];
    java.util.Arrays.fill(exact, (byte) 'x');
    var file = new MockMultipartFile("file", "Exact.java", "text/plain", exact);

    // 100 KB is the limit; exactly at it must pass
    assertThatCode(() -> validator.validate(file)).doesNotThrowAnyException();
  }

  // ── Blank content checks ──────────────────────────────────────────────────

  @Test
  void rejectsEmptyFile() {
    var file = new MockMultipartFile("file", "Empty.java", "text/plain", new byte[0]);

    assertThatThrownBy(() -> validator.validate(file))
        .isInstanceOf(ValidationException.class)
        .hasMessageContaining("empty");
  }

  @Test
  void rejectsWhitespaceOnlyFile() {
    var file = new MockMultipartFile("file", "Blank.java", "text/plain", "   \n\t  \n".getBytes());

    assertThatThrownBy(() -> validator.validate(file))
        .isInstanceOf(ValidationException.class)
        .hasMessageContaining("whitespace");
  }
}
