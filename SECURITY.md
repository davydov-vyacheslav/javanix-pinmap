# Security policy

## Reporting a vulnerability

Please report it **privately** with GitHub's private vulnerability reporting: the "Report a vulnerability" button on the
repository's Security tab (<https://github.com/davydov-vyacheslav/javanix-pinmap/security/advisories/new>). Do not open a
public issue or pull request for it.

Include what you found, how to reproduce it, and which version you tested (`GET /api/v1/info` or the footer of Settings).
This is a single-maintainer project: expect an acknowledgement within about a week and a fix or a decision as soon as the
maintainer can.

## Scope

- The application (`backend/`, `frontend/`, `api/`), its container image and the Helm chart in `deploy/`.
- Sign-in is delegated to the portal's identity provider (see ADR-0011); a flaw in the identity provider itself belongs to the
  portal's repository, `javanix-infrastructure`.

## Supported versions

Only the latest release is supported.

## What the application does about secrets

Secrets are mounted files, never environment variables, values files or logs (`docs/infra-contract.md`). If you find a secret
in the repository or in an image, treat it as a vulnerability and report it the same way.
