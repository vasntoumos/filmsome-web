# Website contributor security rules

- Never invent package names, APIs, methods or configuration; verify against official sources and the installed version.
- Prefer existing verified dependencies. Require explicit founder approval for unfamiliar new third-party packages/actions; review maintainers, provenance, registries, integrity and lifecycle scripts. Commit reproducible lockfiles and use npm ci.
- Never expose privileged credentials. Only the public publishable key belongs in browser code. Do not put SMTP, service-role, signing or management tokens in source, builds, logs or assets. Preserve memory-only Auth and local session cleanup.
- Treat external input and AI-generated code as untrusted until tested and reviewed. Do not bypass security checks to make builds pass. Preserve provider redirect and associated-domain contracts.
- Use least-privilege pinned automation; no production deployment or account changes without founder approval.
