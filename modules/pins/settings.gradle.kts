pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral() // the OpenRewrite plugin pulls its BOM from Maven Central
    }
}

plugins {
    // Downloads the JDK that the toolchain asks for (Java 25) when it is not installed.
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}

dependencyResolutionManagement {
    repositories {
        mavenLocal() // where the other builds are installed; Artifactory later
        mavenCentral()
    }
}

rootProject.name = "pins"
include("pins-core", "pins-app")
