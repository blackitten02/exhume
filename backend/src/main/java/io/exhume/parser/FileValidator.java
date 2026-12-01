package io.exhume.parser;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/**
 * Validates an uploaded file before it reaches the parser (FR-02).
 *
 * <p>Rules:
 *
 * <ul>
 *   <li>Must have a {@code .java} extension
 *   <li>Must not exceed 100 KB (enforced redundantly here; Spring limit set in properties)
 *   <li>Must not be empty or contain only whitespace
 * </ul>
 */
@Component
public class FileValidator {

  private static final long MAX_SIZE_BYTES = 100 * 1024L; // 100 KB

  /**
   * Validates the given multipart file.
   *
   * @throws ValidationException with a human-readable message if validation fails
   */
  public void validate(MultipartFile file) throws ValidationException {
    String filename = file.getOriginalFilename();

    // Extension check
    if (filename == null || !filename.endsWith(".java")) {
      throw new ValidationException(
          "Only .java files are accepted. Received: "
              + (filename != null ? filename : "(no filename)"));
    }

    // Size check
    if (file.getSize() > MAX_SIZE_BYTES) {
      throw new ValidationException(
          "File exceeds the 100 KB size limit ("
              + file.getSize()
              + " bytes). Upload a smaller file.");
    }

    // Blank content check
    try {
      byte[] bytes = file.getBytes();
      if (bytes.length == 0) {
        throw new ValidationException("The uploaded file is empty.");
      }
      String content = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
      if (content.isBlank()) {
        throw new ValidationException("The uploaded file contains only whitespace.");
      }
    } catch (java.io.IOException e) {
      throw new ValidationException("Could not read the uploaded file: " + e.getMessage());
    }
  }
}
