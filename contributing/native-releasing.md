# Releasing the Native Packages

The fork publishes three packages to npm under its own scope: `@rn-ui-sdk/core`, `@rn-ui-sdk/react` and `@rn-ui-sdk/react-native`. They always share one version, which is the fork's own and has nothing to do with upstream's. Each release names the upstream `@ui-sdk` version it contains.

The fork never runs `changeset version` and never adds a changeset, so every shared package keeps upstream's `version` and `CHANGELOG.md`. [releasing.md](releasing.md) is upstream's flow; none of it runs here.

## The Files

- `scripts/native/version.json`: the version the next release publishes.
- `scripts/native/CHANGELOG.md`: one section per version, `## <version>`, starting with ``Contains upstream `@ui-sdk` <version>.``, where the version is the one in `packages/core/package.json`. Each tarball ships this file as its `CHANGELOG.md`.
- `scripts/native/pack.mjs`: builds the three packages and packs them under `@rn-ui-sdk` at that version, with the names, the core dependency and every import rewritten.
- `scripts/native/release.mjs`: `check` exits 1 when the changelog has no section for the version, when that section names another upstream version, or when a shared package's version, its `CHANGELOG.md` or a changeset differs from the upstream commit the registry records. `notes` prints the release notes.

## Release

1. Raise `scripts/native/version.json` and add its section to `scripts/native/CHANGELOG.md`.
2. Run `node scripts/native/release.mjs check`.
3. Run the packed tarballs on an iOS simulator and an Android emulator. `node scripts/native/packed-app.mjs <dir>` makes the playground an app outside the workspace that installs them, checks it with `tsc --noEmit` and bundles it for both platforms. `bash scripts/build-app.sh ios` and `ANDROID_ARCH=arm64-v8a,x86_64 bash scripts/build-app.sh android` in `<dir>/app` build its release apps. Run the device specs on each with `APP_PATH` set to the app in `<dir>/app/.native-build/` ([Device specs](../tests/README.md#device-specs)). Every spec has to pass: this run, not CI's, gates the release, since CI's emulators stall too often to block it ([issue #164](https://github.com/floklein/rn-ui/issues/164)).
4. Merge to `main`. In GitHub, start **Native release** (Actions, Native release, Run workflow) on `main`. Unchecked, **publish** only checks, runs the full suite without its device specs and packs, so a first run tries the release without publishing.
5. Run it again with **publish** checked. It publishes the three tarballs with provenance and creates the release `rn-ui-sdk@<version>`, whose notes name the upstream version. A rerun skips the packages already on npm.

## First Release

npm adds a trusted publisher only to a package that exists, so the first release publishes with a token:

1. On npmjs.com, create the `rn-ui-sdk` organization, or confirm you own it.
2. Create a granular access token with read and write access to the `@rn-ui-sdk` scope, allowed to publish without two-factor authentication.
3. Add it to the repository as the Actions secret `NPM_TOKEN`, then run the workflow with **publish** checked.
4. Add a trusted publisher to each of the three packages: GitHub Actions, repository `floklein/rn-ui`, workflow `native-release.yml`, environment `npm`, with **Allow npm publish** checked, since the workflow runs `npm publish`. npm marks a new trusted publisher pending until a publish uses it, and gives it two days. One that lapses before the next release is added again first.
5. Delete the `NPM_TOKEN` secret and revoke the token. From then on, npm trusts the workflow and no token is stored.
