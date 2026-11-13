// ./gradlew build builds every included build.
tasks.register("build") {
    dependsOn(gradle.includedBuilds.map { it.task(":build") })
}
