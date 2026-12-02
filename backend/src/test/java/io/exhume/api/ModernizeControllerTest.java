package io.exhume.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ModernizeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void modernizeRenamesEnumVariableAndReturnsCompilationResults() throws Exception {
        String source = """
                class Example {
                    void test() {
                        int enum = 10;
                        System.out.println(enum);
                    }
                }
                """;

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "Example.java",
                "text/plain",
                source.getBytes());

        mockMvc.perform(multipart("/api/v1/modernize").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.originalSource").value(source))
                .andExpect(jsonPath("$.modernizedSource").value(
                        org.hamcrest.Matchers.containsString("enumValue")))
                .andExpect(jsonPath("$.changes.length()").value(1))
                .andExpect(jsonPath("$.originalCompilationProbe.status")
                        .value("COMPILE_FAILED"))
                .andExpect(jsonPath("$.modernizedCompilationProbe.status")
                        .value("COMPILED"));
    }

    @Test
    void rejectsNonJavaFile() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "Example.txt",
                "text/plain",
                "some content".getBytes());

        mockMvc.perform(multipart("/api/v1/modernize").file(file))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.stage").value("VALIDATION"));
    }

    @Test
    void rejectsMalformedJavaSource() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "Example.java",
                "text/plain",
                "class Example { void test( { }".getBytes());

        mockMvc.perform(multipart("/api/v1/modernize").file(file))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.stage").value("PARSE"));
    }
}