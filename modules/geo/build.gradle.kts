plugins {
    base
    alias(libs.plugins.rewrite) // OpenRewrite: automated upgrades of Spring Boot and Java
}

// Settings shared by the two subprojects of this module only.
subprojects {
    pluginManager.withPlugin("java") {
        extensions.configure<JavaPluginExtension> {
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
    }
}

// The root build runs this task for the whole module.
tasks.named("build") {
    dependsOn(subprojects.map { "${it.path}:build" })
}
