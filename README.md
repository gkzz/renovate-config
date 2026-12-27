# renovate-config

Shared Renovate presets for `gkzz` repositories.

## Usage

Extend the default preset from your repository's Renovate configuration:

```json5
{
  $schema: "https://docs.renovatebot.com/renovate-schema.json",
  extends: ["github>gkzz/renovate-config"],
}
```

[`default.json`](default.json) is the entry point for the default preset. It loads the shared update policy from [`base.json5`](base.json5).
Keep rules for specific files, tools, and dependency groups in the consuming repository.
This repository defines the shared policy. Mend-hosted Renovate uses it to create update PRs.

## Update policy

By default, updates require Dependency Dashboard approval, a 14-day release age, and manual merging.
The shared schedule is Monday in `Asia/Tokyo`.
Before merging, check CI, release notes, and the need and risk of the update.
See [the review policy](docs/review-policy.md) for review criteria and security alert settings.

## GitHub Actions

The default preset pins eligible versioned actions to commit SHAs.
Repositories using `actions.lock` can also extend the optional [`actions-lock.json5`](actions-lock.json5) preset.
See [the lockfile guide](docs/actions-lock.md) for setup and updates.

This repository enables these presets in its own [`renovate.json5`](renovate.json5) and checks its [actions.lock](.github/workflows/actions.lock) with a [CI workflow](.github/workflows/verify-lockfile.yml).

### vee composite actions

Add `github>gkzz/renovate-config:vee-shared.json5` after the [lockfile preset](actions-lock.json5) if you use `gkzz/vee/.github/actions/vee-diff@main` or `gkzz/vee/.github/actions/vee-pnpm-experimental@main`.
Run `gh actions-lock` to create the initial lock entry.

We use our own vee actions to review dependency updates. Keep `@main` in workflows.
The [vee preset](vee-shared.json5) tracks the commit that both actions share in the `gkzz/vee@main` entry of `.github/workflows/actions.lock`.

Because vee changes frequently, only its lockfile digest updates use a one-day stability window.
Renovate currently adds a 30-minute buffer and waits if the commit timestamp is missing.
Other dependencies keep their existing policy. The Monday schedule in Asia/Tokyo and Dashboard approval still apply.
Review the commit range and run `gh actions-lock --verify` before merging.
See the [offline regression check](docs/actions-lock.md#check-the-vee-digest-preset) when upgrading the tooling.
If vee adds remote action dependencies, regenerate the lockfile and review the full dependency graph.

## Node.js

Repositories managing Node.js with mise can extend the optional [`node-preset.json5`](node-preset.json5) preset after the default preset:

```json5
{
  $schema: "https://docs.renovatebot.com/renovate-schema.json",
  extends: [
    "github>gkzz/renovate-config",
    "github>gkzz/renovate-config:node-preset.json5",
  ],
}
```

This preset disables Node.js major updates and separates patch and minor updates from the shared toolchain group.
Approve minor updates in the Dependency Dashboard after reviewing patch updates.
When adopting this preset in `gkzz/renodash`, remove the two equivalent Node.js rules from its local `packageRules`.

## Go

To opt in, extend [`go-preset.json5`](go-preset.json5) after the default preset.
The Go module rules work with or without mise.

```json5
{
  $schema: "https://docs.renovatebot.com/renovate-schema.json",
  extends: [
    "github>gkzz/renovate-config",
    "github>gkzz/renovate-config:go-preset.json5",
  ],
}
```

### Dependency update policy

| Target | Update policy |
| --- | --- |
| Direct Go modules | Eligible for major, minor, and patch updates. |
| Indirect Go modules | Updates are enabled. Standalone major proposals for these dependencies are disabled. Other updates can still change the dependency graph. |
| `go` directive | Standalone proposals are disabled. Go commands run during a dependency update can still change this directive. |
| `toolchain` directive | Uses Renovate's standard Go Modules manager behavior. |
| Tools managed by mise | Supported tools such as Go and golangci-lint use the default preset's `toolchain` group. |

Eligible updates still follow the default preset's [review policy](docs/review-policy.md), including Dashboard approval, the release-age window, the shared schedule, and manual merging.
Renovate can update versioned remote `replace` targets. Local replacements are skipped. Packages named in a `tool` directive are updated through their module requirements.
Keep project-specific overrides in the consuming repository's `packageRules`.

### Reviewing Go module updates

- Check the `go.mod` and `go.sum` diff for unexpected changes to transitive dependencies or a higher minimum Go version. Check the release notes and CI results under the shared review policy.
- During artifact updates with an existing `go.sum`, Renovate attempts `go get` followed by `go mod tidy` for non-major module updates. Without `go.sum`, it skips the artifact step. If artifact updates are skipped or fail, run `go mod tidy` locally as needed.
- For major updates, Renovate skips `go mod tidy` under this preset. Check the migration guide and breaking changes, update imports and application code where needed, then run `go mod tidy` and the affected tests.
- Review compatibility even for minor or patch updates from `v0`. This also applies to `v0` pseudo-versions, where the commit diff may be more useful than release notes.
- When updating Go or golangci-lint with mise, check their compatibility and review changes to `mise.lock` if the repository tracks it. If the project supports a minimum Go version, run its tests with that version.

### Go version management

| Setting | Role |
| --- | --- |
| `go` in `go.mod` | Declares the minimum required Go version. |
| `toolchain` in `go.mod` | Suggests a toolchain for work in the module. Go selects the actual toolchain according to its toolchain settings. |
| mise configuration | Selects tool versions for development and CI where mise is used. Updating mise's Go version does not synchronize either `go.mod` directive. |
| Renovate artifact environment | Runs `go get` and `go mod tidy`. Renovate derives its Go constraint from `constraints.go` or the module's directives where available. The actual version depends on the runner and can differ from mise. |

See the [Go toolchain documentation](https://go.dev/doc/toolchain) and the [Renovate Go Modules manager reference](https://docs.renovatebot.com/modules/manager/gomod/) for details.
Repositories that need to filter candidates by Go compatibility can opt in to [`constraintsFiltering: "strict"`](https://docs.renovatebot.com/modules/manager/gomod/#only-suggesting-updates-that-match-your-go-directive) and verify compatibility in CI.

## Validation

[CI](.github/workflows/validate.yml) runs `actionlint` and validates all six preset files and this repository's `renovate.json5` with `renovate-config-validator`.
Check each consuming repository's Renovate configuration with the validator.
