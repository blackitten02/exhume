package io.exhume.modernize;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ModernizationServiceTest {

    @Test
    void serviceCanBeCreated() {
        ModernizationService service = new ModernizationService();

        assertThat(service).isNotNull();
    }
}
