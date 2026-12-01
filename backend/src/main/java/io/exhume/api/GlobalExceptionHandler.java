package io.exhume.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * Converts infrastructure exceptions that escape the controller into well-formed {@link
 * ErrorResponse} bodies.
 *
 * <p>Spring intercepts multipart uploads that exceed {@code spring.servlet.multipart.max-file-size}
 * before the controller method is invoked, throwing {@link MaxUploadSizeExceededException}. Without
 * this handler that exception propagates as HTTP 500. We convert it to HTTP 400 so that AC-04 is
 * satisfied end-to-end.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

  @ExceptionHandler(MaxUploadSizeExceededException.class)
  public ResponseEntity<ErrorResponse> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(
            new ErrorResponse(
                "VALIDATION",
                "File exceeds the 100 KB size limit. Upload a smaller file.",
                ex.getMessage()));
  }
}
