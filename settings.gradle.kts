rootProject.name = "pinmap"

// Each folder is a complete, independent Gradle build. The order of these lines does not matter:
// Gradle works out the build order from the dependencies between the builds.
includeBuild("shared/common")
includeBuild("modules/auth")
includeBuild("modules/geo")
includeBuild("modules/pins")
includeBuild("app")
