# AGENTS.md

These instructions apply throughout `Black-Thunder/ioBroker.mitsubishi-local-control`
(npm package `iobroker.mitsubishi-local-control`). This adapter controls Mitsubishi
devices on the local network. Preserve operation without cloud services.

Read this file before editing. Check the working tree for existing changes and
preserve unrelated work. Keep this guide current when project conventions change.

## Project layout

| Path | Responsibility |
| --- | --- |
| `src/main.ts` | Adapter lifecycle, polling, object creation and state updates |
| `src/lib/iobroker/` | Configuration validation, command handling, state metadata and utilities |
| `src/lib/mitsubishi/` | Local API, protocol, device model, controller and changesets |
| `src/lib/adapter-config.d.ts` | TypeScript declarations for adapter settings |
| `io-package.json` | Adapter metadata, controller and admin requirements, native defaults and instance objects |
| `admin/jsonConfig.json`, `admin/i18n/` | Admin settings and translations |
| `src/**/*.test.ts`, `test/` | Unit tests, Mocha setup, package and integration tests |
| `README.md`, `docs/en/`, `docs/de/` | Overview, changelog and user guides |
| `package.json`, `.releaseconfig.json` | npm scripts, package contents and release plugins |
| `.github/workflows/test-and-release.yml` | CI checks, cross-platform tests and npm deployment |

## Build and compatibility

- Write TypeScript compatible with Node.js 22, the minimum supported runtime.
  Keep compatibility with the controller and admin versions in `io-package.json`.
- Edit `src/`. Never hand-edit generated JavaScript or source maps in `build/`.
  Git ignores `build/`. Never commit it. Keep it in `package.json` under
  `files` so the npm package includes the entry point `build/main.js`.
- Run `npm run build` before local tests and packaging. The `prebuild` script
  removes the previous output. Keep `build: true` in both the adapter test
  and deployment actions. Do not introduce build steps in npm installation hooks.
- Keep `common.nogit: true` because GitHub checkouts lack compiled files.
  Users install the published package through ioBroker.

## Device communication

- Reuse `MitsubishiAPI`, the device controller and the changeset implementation.
  Keep protocol details out of the ioBroker state handlers. Preserve encryption,
  payload encoding and response handling unless the task requires a protocol change.
- The local API uses Axios with a device-specific user agent, a timeout and
  explicit HTTP status handling. Preserve these behaviors when modifying requests.
- Polling is configured in seconds. The default is 60. Missing, zero or
  below-minimum intervals are reset to 15 seconds by `configValidator.ts`.
  A valid device entry needs a name and an IPv4 address.
- Keep polling independent per device. Skip polling during a command, avoid
  overlapping requests and isolate failures so other devices continue working.
- Keep device IDs under `devices.<normalized MAC>`. Use the same normalization
  for object creation, state updates and reachability. Preserve existing IDs
  across name and IP changes.
- Keep `info.deviceOnline` and `info.unreachable` under each device inverse
  to one another and acknowledged. Distinguish both from the instance-level
  `info.connection` and from device-reported errors.
- Never remove objects because a device timed out or became unreachable.
  Assess effects on scripts, VIS bindings and history before changing IDs,
  roles, types, units, value mappings or object cleanup behavior.

## ioBroker development

- Use the adapter API from `@iobroker/adapter-core`. Create parent objects
  before children. States are leaves. Sanitize external ID components and
  reserve dots for hierarchy separators.
- Preserve user customizations when creating or updating objects. Use
  meaningful roles and explicit types, read and write flags.
- Handle commands only for writable states with `ack: false`. Write device
  feedback with `ack: true`. If a command fails, reconcile with the actual
  device value when available. Never acknowledge an unverified target as applied.
  Account for acknowledgement changes even when the value stays the same.
- Use adapter-managed timers. On unload, stop polling, clean up controllers
  and release resources. Call the unload callback exactly once even on failure.
  Handle promise rejections and avoid blocking I/O in runtime code.
- Log useful context and actionable errors. Keep polling details at debug
  level or lower and avoid repeated identical errors. Never expose credentials,
  encryption keys or sensitive payloads in logs, test fixtures or commits.

## Settings, translations and documentation

- Keep `admin/jsonConfig.json`, `native` in `io-package.json`,
  `src/lib/adapter-config.d.ts` and runtime validation consistent. Consider
  existing installations where a new setting may be absent.
- Use password fields for new secrets and list them in both `encryptedNative`
  and `protectedNative`.
- Write code, comments, logs, README entries and commit messages in English.
  Add UI strings to `admin/i18n/en.json`. Use `npm run translate` or translate
  manually. Review the diff and verify all 11 language files are complete.
- Keep the English and German guides in sync. Document defaults, limits,
  empty or zero values and effects on existing configurations where relevant.
- Record user-visible changes under `### **WORK IN PROGRESS**` in the README
  changelog. Create the heading outside the placeholder comment if absent.
  Follow the existing attribution style. Leave released entries intact.

## Verification

For source changes, run the following from the repository root. On Windows,
use `npm.cmd` if PowerShell blocks the npm script.

| Command | Purpose |
| --- | --- |
| `npm run build` | Compile TypeScript into the ignored `build/` directory |
| `npm run check` | Type-check without emitting files |
| `npm run lint` | Run ESLint |
| `npm test` | Run `test:unit` and `test:package` |
| `npm run test:integration` | Run the adapter with a real js-controller via `@iobroker/testing` |

- Add focused `*.test.ts` files alongside changed logic. Run them with
  `npm run test:unit`. Keep this script name for the ioBroker CI action.
  Use Mocha with `node:assert/strict` and run `npm run coverage` for coverage.
- Mock network traffic and use synthetic device data. Cover failed requests,
  state acknowledgements and recovery where relevant. Keep automated tests
  independent of real devices and credentials.
- For documentation-only changes, check paths, commands, formatting and the
  diff. For packaging or metadata changes, also verify package contents with
  `npm pack --dry-run` and run the repository checker when applicable.

  ```sh
  npx @iobroker/repochecker https://github.com/Black-Thunder/ioBroker.mitsubishi-local-control --local
  ```

- Report which checks ran, failures and any unverified behavior. Never weaken
  checks, skip failing tests or change CI to disguise a failure.

## Scope and releases

- Keep changes focused. Avoid unrelated formatting, dependency upgrades and
  changes to generated tooling. Keep `package-lock.json` in sync with npm
  dependency changes. Verify clean installation with `npm ci` when changing
  dependencies or release tooling.
- Only release on explicit request. Use the configured release script
  (`npm run release patch`, `minor` or `major` as requested). Leave version
  bumps, `common.news` and release changelog conversion to the release process.
- The npm `prerelease` script runs `npm ci` before the release CLI starts,
  including dry runs. Keep automatic lockfile regeneration disabled in
  `.releaseconfig.json`. The release hooks update only `version` and
  `packages[""].version` in `package-lock.json` before manual review and
  verify the result against HEAD after review, before Git commits and tags.
  This preserves optional dependencies for other platforms. Commit dependency
  changes separately and never pass `--update-lockfile` or `--force-update-lockfile`.
  The CLI skips exec hooks in dry runs. Run `npm run test:package` to test them.
- Require explicit authorization for pushes, tags, publishing, external posts,
  opening or commenting on issues or pull requests, and rewriting Git history.
  Preserve the published adapter name and namespace.

## References

When available, use the ioBroker Docs MCP tool `search_adapter_development`
for ioBroker-specific development, troubleshooting and reviews. Verify APIs
against the installed versions and consult the relevant source files. Adapt
new project templates to this repository's current conventions.

- [Adapter development](https://github.com/ioBroker/ioBroker.docs/blob/master/docs/en/dev/adapterdev.md)
- [Best practices](https://github.com/ioBroker/ioBroker.docs/blob/master/docs/en/dev/bestpractices.md)
- [State roles](https://github.com/ioBroker/ioBroker.docs/blob/master/docs/en/dev/stateroles.md)
- [Object schema](https://github.com/ioBroker/ioBroker.docs/blob/master/docs/en/dev/objectsschema.md)
- [jsonConfig](https://github.com/ioBroker/ioBroker.docs/blob/master/docs/en/dev/adapterjsonconfig.md)
- [Repository checker](https://github.com/ioBroker/ioBroker.repochecker)
