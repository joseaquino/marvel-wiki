# Marvel Wiki dependency update and security audit

PR target is `main`. The branch starts at `f75f984`, the merge of PR #20.
Reviewed on 2026-11-28. The app serves anonymous catalog pages backed by Marvel
and stores bookmarks in the browser. The review covered the Pages Router,
browser code and static assets, the Marvel requests, lockfile, Docker build and
runtime, Cloud Build configuration, and credential handling in source and history.
[PR #20](https://github.com/joseaquino/marvel-wiki/pull/20)

## Changes in priority order

1. **Credential exposure.** Removed the checked-in Marvel public key and the
   README instructions to place the private key in the Dockerfile. Signing now
   runs server-side using two runtime environment variables. The Docker context
   has a source allowlist and ignores env files and local npm credentials.
2. **Known dependency vulnerabilities and outdated runtime.** Replaced Yarn
   Classic with npm and a single lockfile. Upgraded the framework, React, and
   runtime versions listed below. The deployed scan reported CVE-2026-69153 in
   PostCSS 8.5.18. The maintainer lists 8.5.23 as the first fix, and the candidate
   resolves 8.5.34. [PostCSS advisory](https://github.com/postcss/postcss/security/advisories/GHSA-fxqj-rqcc-2cmp)
3. **Public routes and upstream requests.** Validated collection, ID, filter,
   sort, and pagination inputs before contacting Marvel. Encoded parameters,
   disallowed redirects, bounded request time to five seconds per request, and
   mapped failures to sanitized 503 responses. Detail pages return 404 for
   missing records and can still show the main record if its related data fails.
   Pagination uses a same-origin GET handler with a fixed upstream. The app
   now sets a production content security policy and framing, referrer, and
   MIME-sniffing headers. The unused Next image optimizer is disabled.
4. **Build and browser compatibility.** Cloud Build uses a digest-pinned Docker
   builder and still publishes commit-tagged candidates. The image build runs
   lint and tests before compilation. The standalone runner runs as UID 1001
   and ships the Node executable, traced application dependencies, and public
   assets. Fixed filter URL encoding and pagination state, migrated the
   virtualized bookmark list, and preserved saved bookmarks with corrupt or
   unavailable storage handled safely.

## Selected versions and retained dependencies

| Package or base | Decision |
| --- | --- |
| Node 26.13.1 and Alpine 3.24.4 | Latest Node LTS release and Alpine stable release found in official metadata. Both image references use manifest digests. The small Alpine runner refreshes patched system packages at build time. It needs `libatomic` to run the Node 26 executable. |
| npm 12.2.3 | Latest stable npm release verified with Node 26. The Docker build installs this version and uses `npm ci --ignore-scripts`. |
| Next.js 16.4.6 | Latest release on the supported Next 16 line. Kept the Pages Router and standalone output. Selected webpack because Turbopack emitted executable inline markup that the production policy blocked. |
| React and React DOM 19.3.1 | Matched versions in the Next.js peer range. |
| React Window 2.5.4 | Kept virtualization for saved lists and migrated to the v2 row API. |
| NProgress 0.2.0 | Latest published version, retained for route feedback. It has no newer published release, no runtime dependencies, and no findings in the npm audit. |
| Sass 1.108.2 | Kept for the existing SCSS. |
| ESLint 10.16.0, Next lint plugin 16.4.6, globals 17.14.0 | Next 16 removed `next lint`. The standalone ESLint check uses the Next rules and JavaScript correctness checks. |
| PostCSS 8.5.34 and other transitive dependencies | The one override advances Next's exact 8.5.23 pin within PostCSS 8. The new lock resolves the other packages within upstream-supported constraints. Next pins its SWC helpers and styled-jsx, and its lint plugin pins fast-glob and eslint-utils. PostCSS uses Nano ID 3, and Sass uses Chokidar 5. These are held by their consumers and have zero findings in the npm audit. The previous Yarn overrides and the isomorphic fetch shim are removed. |

Versions and compatibility checked against official sources.
[Node release](https://nodejs.org/en/blog/release/v26.13.1) ·
[Alpine release branches](https://alpinelinux.org/releases/) ·
[npm release](https://github.com/npm/cli/releases/tag/v12.2.3) ·
[Next.js support policy](https://nextjs.org/support-policy) ·
[Next.js 16 upgrade guide](https://nextjs.org/docs/pages/guides/upgrading/version-16) ·
[Next.js release](https://github.com/vercel/next.js/releases/tag/v16.4.6) ·
[React release](https://github.com/facebook/react/releases/tag/v19.3.1) ·
[React Window release](https://github.com/bvaughn/react-window/releases/tag/2.5.4) ·
[Sass release](https://github.com/sass/dart-sass/releases/tag/1.108.2) ·
[PostCSS release metadata](https://registry.npmjs.org/postcss/8.5.34) ·
[NProgress release metadata](https://registry.npmjs.org/nprogress/0.2.0)

## Residual issues before promotion

- **Historical Marvel key.** Gitleaks 8.30.1 flagged one credential in the
  historical `.env.local` from commit `3f4842f`. Revoke or rotate the exposed
  key if it is still active. Its current validity is unknown.
- **Replace the retired catalog provider.** Marvel confirmed the developer
  portal sunset in a November 2025 notice to developers. The gateway returned
  HTTP 500 during the review. Fixture checks cover application behavior. A
  working catalog depends on a replacement data source. If that source uses
  a shared quota, apply its caching rules and request budget across both the
  server-rendered pages and catalog API routes.
- **Registry scan.** The recorded on-demand scan
  `ae97db0a-be2d-4473-9534-da7928e62965` and current Artifact Registry results
  agree for the deployed PR #20 image
  (`sha256:7f91d0b5aaebc2cd19fcb9c9ee746f68c5835c1ba4378de2fbea0b028ea8c363`).
  Both show one medium finding, CVE-2026-69153 in PostCSS 8.5.18 with a fix in
  8.5.23, and zero high or critical findings. The candidate scan below was
  run locally. For a later release, follow the sibling Logikode Cloud runbook
  `docs/operations/deployment.md#promote-a-scanned-image` and scan the exact
  published digest before promotion.

## Validation

- Node 26.13.1 and npm 12.2.3. `npm ci --ignore-scripts` left the lockfile
  unchanged at SHA-256
  `ac67c6aa2c93f439b88f7fc034690520278464d76052a5d12e3fce1138487d00`.
  Full and production-only npm audits reported zero findings.
- ESLint, eight Node regression tests, and the webpack standalone production
  build passed. The tests cover provider signing, filter encoding, validation,
  upstream errors, missing credentials, details, and stored bookmarks.
- Local development and standalone starts passed with fixtures. In the browser,
  filtering, sorting, loading a second page, navigating to a detail, and
  adding, removing, and undoing removal of a bookmark worked under the
  production content security policy.
- The Linux/amd64 Docker candidate passed 44 HTTP checks, including the
  homepage, comics, bookmarks, details for listed fixture records, related-data
  endpoints, filters, sorting before pagination, error statuses, Pages Router
  data responses, favicon, manifest, icon, and built JS and CSS. Without
  credentials the catalog returned 503, while bookmarks and the favicon
  returned 200. The runner reported UID 1001, Node 26.13.1, OpenSSL 3.5.9,
  and PostCSS 8.5.34. The runner filesystem had no npm executable or
  `.env.local`.
- Trivy 0.76.2 scanned the local candidate image ID
  `sha256:fd41868ed5fbb0034427e7899c3b9579bd4ec122a49d1c4d6dce28b9a39a8ff9`.
  With the 2026-11-28 19:00 UTC database, it reported zero Alpine or Node
  package vulnerabilities at every severity and zero secrets. The
  candidate was built and scanned locally.
- Gitleaks reported zero findings in the current source tree. The Cloud
  Build configuration parsed successfully and still publishes one
  commit-tagged image.

### Repeat the standalone smoke check

```sh
docker build --platform linux/amd64 -t marvel-wiki:audit .
docker run --platform linux/amd64 --rm -d --name marvel-wiki-audit \
  -p 127.0.0.1:43127:3000 \
  -v "$PWD/test/fixtures/marvel-gateway.mjs:/tmp/marvel-gateway.mjs:ro" \
  -e NODE_OPTIONS=--import=/tmp/marvel-gateway.mjs \
  -e MARVEL_PUBLIC_KEY=fixture-public -e MARVEL_PRIVATE_KEY=fixture-private \
  marvel-wiki:audit
node test/smoke-standalone.mjs
docker stop marvel-wiki-audit
```

The fixture intercepts Marvel requests inside the local server process. The
smoke script checks page content, filters, sorting, pagination, validation
errors, missing records, the production policy, and public and built assets.
