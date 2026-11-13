plugins {
    `java-library`
    `maven-publish`
    alias(libs.plugins.openapi.generator)
}

// The pins module library: its implementation and its REST contract (src/main/openapi/pins.yaml).
// DTOs and REST interfaces are generated from the OpenAPI file (ADR-0008).
val generatedDir = layout.buildDirectory.dir("generated/openapi")

openApiGenerate {
    generatorName = "spring"
    inputSpec = layout.projectDirectory.file("src/main/openapi/pins.yaml").asFile.path
    outputDir = generatedDir.get().asFile.path
    apiPackage = "com.javanix.pinmap.pins.api.rest"
    modelPackage = "com.javanix.pinmap.pins.api.dto"
    globalProperties = mapOf("apis" to "", "models" to "") // no supporting files (Spring configuration classes)
    configOptions = mapOf(
        "useSpringBoot3" to "true", // jakarta.* packages; Boot 4 needs no other change for interfaces and DTOs
        "interfaceOnly" to "true",
        "useTags" to "true",
        "documentationProvider" to "none",
        "skipDefaultInterface" to "true",
        "openApiNullable" to "false",
        "useBeanValidation" to "true",
    )
}

dependencies {
    api(platform(libs.spring.boot.dependencies))
    implementation(libs.common)
    api("org.springframework:spring-web")
    api("org.springframework:spring-context")
    api("jakarta.validation:jakarta.validation-api")
    api("jakarta.annotation:jakarta.annotation-api")
    api("com.fasterxml.jackson.core:jackson-annotations")
}

sourceSets.main {
    java.srcDir(generatedDir.map { it.dir("src/main/java") })
}

tasks.compileJava {
    dependsOn(tasks.openApiGenerate)
}

publishing {
    publications {
        create<MavenPublication>("maven") {
            from(components["java"])
        }
    }
}
