# Tasks: shared-libraries

- [x] S1 Proposal and spec deltas (`platform`, `identity`, `pins`)
- [x] B1 Gradle: the repository, the catalog pins, the three dependencies (libs.versions.toml pins 0.1.1, the repository with includeGroup)
- [x] B2 Delete the copies the libraries own; `AccountService` implements `PortalAccounts`; imports of `UserPrincipal`, `ExternalProfile` and the exceptions; `Limits` keeps projects, pins and connections only (23 main files and 975 lines deleted; AccountService implements PortalAccounts)
- [x] B3 Properties: `application.yaml`, test properties and tests use `portal.*`; `portal.security.public-get` and `portal.security.csp.*` (application.yaml; the CSP additions as properties)
- [x] B4 Tests: the test kit from the library, the moved tests removed, `ArchitectureTests` on `PortalArchitectureRules` plus the geo-formula rule, `ModulesTests` green (279 tests, 0 failures: 324 before, 45 moved to the libraries; the scaleTest passes)
- [x] B5 `bootJar` with AOT, `docker build`, `deploy/ci/image-smoke.sh` (bootJar with processAot, docker build resolving the libraries from the public URL, image-smoke passed, image 139 MB)
- [x] C1 Chart: ConfigMap keys, the secret file name, `values-ci`, chart checks, `image-smoke.sh` names; `helm lint`, `helm template`, kubeconform (helm lint, template, kubeconform 14 of 14, chart-checks with the new portal.* assertion)
- [x] D1 Docs: `infra-contract.md`, `configuration.md`, `CLAUDE.md`, `README.md`, ADR-0011, `REVIEW_LESSONS.md`, `TODO.md` (infra-contract, configuration, CLAUDE.md, README, ADR-0011, REVIEW_LESSONS, TODO)
- [x] K1 Deploy to the local k3d and check the behaviour, the headers and a browser (no CSP violations, the map canvas not empty) (deployed to the local k3d as revision 4; the behaviour snapshot equals the old one except the CSP source order; / and /map render in Chromium with no CSP violation; e2e 90 of 90)
- [x] I1 infrastructure: the pinmap notes in the runbook; `check-shared-copies.sh` copes with two wired apps (publish-java-libs.md pinmap section; check-shared-copies.sh copes with two wired apps)
