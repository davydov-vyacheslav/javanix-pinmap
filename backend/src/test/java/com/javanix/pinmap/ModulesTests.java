package com.javanix.pinmap;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

/** Module boundaries without a database, so it runs where Docker is unavailable. */
class ModulesTests {

    @Test
    void modulesAreWellFormed() {
        ApplicationModules.of(PinmapApplication.class).verify();
    }
}
