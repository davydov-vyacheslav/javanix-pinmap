plugins {
    java
    alias(libs.plugins.spring.boot)
}

// The auth module as a standalone Spring Boot application (microservice mode).
// The main class and application.yml come with the code.
dependencies {
    implementation(project(":auth-core"))
}

// A bootable jar needs a main class. Enable this when there is one.
tasks.bootJar {
    enabled = false
}
