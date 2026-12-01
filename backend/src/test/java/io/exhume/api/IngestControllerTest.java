package io.exhume.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class IngestControllerTest {

  @Autowired MockMvc mockMvc;

  // ── Happy path: SimpleCalculator.java ────────────────────────────────────

  @Test
  void simpleCalculatorReturns200WithParseResultAndProbeStatus() throws Exception {
    Path samplePath =
        Path.of(
            System.getProperty("user.dir"),
            "..",
            "samples",
            "SimpleCalculator",
            "SimpleCalculator.java");
    byte[] bytes = Files.readAllBytes(samplePath);

    MockMultipartFile file =
        new MockMultipartFile("file", "SimpleCalculator.java", "text/plain", bytes);

    MvcResult result =
        mockMvc
            .perform(multipart("/api/v1/ingest").file(file))
            .andExpect(status().isOk())
            // Top-level structure
            .andExpect(jsonPath("$.originalSource").isNotEmpty())
            .andExpect(jsonPath("$.classes").isArray())
            .andExpect(jsonPath("$.warnings").isArray())
            // compilationProbe must always be present (FR-05, FR-06)
            .andExpect(jsonPath("$.compilationProbe").exists())
            .andExpect(jsonPath("$.compilationProbe.status").isNotEmpty())
            .andExpect(jsonPath("$.compilationProbe.diagnostics").isArray())
            .andReturn();

    String body = result.getResponse().getContentAsString();

    // compilationProbe.status must be one of the four valid values
    assertThat(body)
        .containsAnyOf("COMPILED", "COMPILED_WITH_WARNINGS", "COMPILE_FAILED", "NOT_ATTEMPTED");

    // At least one class extracted (SimpleCalculator)
    assertThat(body).contains("SimpleCalculator");
  }

  // ── Error path: non-.java extension → HTTP 400 ───────────────────────────

  @Test
  void nonJavaFileReturns400() throws Exception {
    MockMultipartFile file =
        new MockMultipartFile("file", "readme.txt", "text/plain", "not java".getBytes());

    mockMvc
        .perform(multipart("/api/v1/ingest").file(file))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.stage").value("VALIDATION"))
        .andExpect(jsonPath("$.message").isNotEmpty());
  }

  // ── Error path: empty file → HTTP 400 ───────────────────────────────────

  @Test
  void emptyFileReturns400() throws Exception {
    MockMultipartFile file = new MockMultipartFile("file", "Empty.java", "text/plain", new byte[0]);

    mockMvc
        .perform(multipart("/api/v1/ingest").file(file))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.stage").value("VALIDATION"));
  }

  // ── Error path: syntax error → HTTP 422 ─────────────────────────────────

  @Test
  void syntaxErrorReturns422() throws Exception {
    String broken = "public class Broken { public void method() { ";
    MockMultipartFile file =
        new MockMultipartFile("file", "Broken.java", "text/plain", broken.getBytes());

    mockMvc
        .perform(multipart("/api/v1/ingest").file(file))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.stage").value("PARSE"))
        .andExpect(jsonPath("$.message").isNotEmpty());
  }

  // ── Error path: file over 100 KB → HTTP 400 (AC-04 end-to-end) ──────────
  //
  // Spring intercepts the upload before the controller when the multipart limit is exceeded,
  // throwing MaxUploadSizeExceededException. GlobalExceptionHandler converts that to HTTP 400.

  @Test
  void fileOver100KbReturns400() throws Exception {
    byte[] big = new byte[100 * 1024 + 1];
    java.util.Arrays.fill(big, (byte) 'x');
    MockMultipartFile file = new MockMultipartFile("file", "Big.java", "text/plain", big);

    mockMvc
        .perform(multipart("/api/v1/ingest").file(file))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.stage").value("VALIDATION"));
  }

  // ── Probe present for LegacyInventory (COMPILE_FAILED path) ─────────────

  @Test
  void legacyInventoryReturns200WithCompileFailedProbe() throws Exception {
    Path samplePath =
        Path.of(
            System.getProperty("user.dir"),
            "..",
            "samples",
            "LegacyInventory",
            "LegacyInventory.java");
    byte[] bytes = Files.readAllBytes(samplePath);

    MockMultipartFile file =
        new MockMultipartFile("file", "LegacyInventory.java", "text/plain", bytes);

    mockMvc
        .perform(multipart("/api/v1/ingest").file(file))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.compilationProbe.status").value("COMPILE_FAILED"))
        .andExpect(jsonPath("$.compilationProbe.diagnostics").isArray());
  }
}
