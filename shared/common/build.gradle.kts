plugins {
    `java-library`
    `maven-publish`
    alias(libs.plugins.rewrite) // OpenRewrite: automated upgrades
}

// Shared library: ids, errors, paging. Depends on no module.
java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

tasks.withType<JavaCompile>().configureEach {
    options.compilerArgs.add("-parameters")
}

tasks.withType<Test>().configureEach {
    useJUnitPlatform()
}

publishing {
    publications {
        create<MavenPublication>("maven") {
            from(components["java"])
        }
    }
}
