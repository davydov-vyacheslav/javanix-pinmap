plugins {
    java
    alias(libs.plugins.spring.boot)
    alias(libs.plugins.rewrite) // OpenRewrite: automated upgrades
}

// The monolith: all module cores in one Spring Boot application.
// The modules are NOT project dependencies. They are installed libraries resolved by version,
// so this build keeps working when the modules live in other repositories.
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

dependencies {
    implementation(libs.auth.core)
    implementation(libs.geo.core)
    implementation(libs.pins.core)

    testImplementation(libs.archunit) // architecture tests
}

// A bootable jar needs a main class. Enable this when there is one.
tasks.bootJar {
    enabled = false
}
