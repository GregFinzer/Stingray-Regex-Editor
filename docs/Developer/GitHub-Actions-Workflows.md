# GitHub Actions Workflows

## Overview

The checks run on pull requests and main branch pushes. Configure GitHub Pages to use GitHub Actions and require the CI validate job in branch protection.

```mermaid
flowchart LR
 PR[Pull request] --> Revision[Increment revision]
 PR --> CI
 Main[Main push] --> CI
 CI --> Tests[Test suite]
 Tests --> Coverage[Coverage and test logs]
 Coverage --> Docs[Publish documentation]
 CI --> Docs
 CI --> Packages[Build releases]
 Packages --> Release[Release on merge commit]
```

## Increment revision

When a same-repository pull request opens or reopens, the workflow uses `PIPELINE_TOKEN` to push a revision bump if needed. The token needs permission to update the source branch. The workflow runs `scripts/revision.py` from the trusted base commit.

If the token is unavailable, the workflow posts a notice and skips the automatic bump. Update the application version in `Cargo.toml` and `Cargo.lock` before merging. CI still requires a version newer than the target branch's version, except when first adding `Cargo.toml`.

## CI

On pull requests targeting main and pushes to main, check formatting, run Clippy and cargo audit, call Test suite, scan with CodeQL and Gitleaks and verify the revision. The validate job checks the job outcomes.

## Test suite

Called from CI. Run Cargo tests, scripts/coverage.py, browser checks and scripts/test-pipeline.sh. Upload test logs, HTML, LCOV and the coverage badge as test-results.

## Publish documentation

After successful main CI, install the locked documentation requirements, build MkDocs in strict mode, add the coverage badge from test-results and deploy the Pages artifact.

## Build releases

Run manually or after successful main CI. Invoke packaging/build-releases.sh on Linux, Windows and macOS runners. Upload AppImage, DEB, RPM, Arch, ZIP and Windows installer artifacts. For a merge commit, scripts/release.sh verifies the expected files, creates SHA256SUMS and publishes the versioned release using the GitHub CLI.
