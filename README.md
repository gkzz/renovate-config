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

[`default.json`](default.json) loads the shared policy from [`renovate.json5`](renovate.json5).
Keep rules for specific files, tools, and dependency groups in the consuming repository.
This repository defines shared policy; Mend-hosted Renovate creates update PRs.

## Update policy

Updates require Dependency Dashboard approval, a 14-day release age, and manual merging.
The shared schedule is Monday in `Asia/Tokyo`.
Before merging, check CI, release notes, and the need and risk of the update.
See [the review policy](docs/review-policy.md) for review criteria and security alert settings.

## GitHub Actions

The default preset pins actions inline to commit SHAs.
Repositories using `actions.lock` can also extend the optional [`actions-lock`](actions-lock.json) preset.
See [the lockfile guide](docs/actions-lock.md) for setup and updates.

このリポジトリ自身も [renovate.json](renovate.json) で両方の preset を適用し、[actions.lock](.github/workflows/actions.lock) と[検証 CI](.github/workflows/verify-lockfile.yml) を管理します。運用手順は[ガイド](docs/actions-lock.md)を参照してください。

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

```json5
{
  $schema: "https://docs.renovatebot.com/renovate-schema.json",
  extends: [
    "github>gkzz/renovate-config",
    "github>gkzz/renovate-config:go-preset.json5",
  ],
}
```

- Renovate allows major, minor, and patch updates for direct Go module dependencies. Indirect dependencies are eligible for updates, with major updates disabled.
- Renovate runs `go mod tidy` after non-major module updates when `go.sum` exists. For direct major updates, review any import-path and application changes and run `go mod tidy` manually before merging. Review changes to `go.mod` and `go.sum`, including any increase in the minimum Go version required by an updated dependency.
- The `go` directive in `go.mod` declares the minimum required Go version. The preset disables standalone updates to that directive and leaves `toolchain` directive updates to Renovate's standard behavior.
- If you use mise, pin the Go version for development and CI in your mise configuration. Renovate's built-in mise manager updates supported tools such as `go` and `golangci-lint` under the default preset's `toolchain` group. The module rules also work without mise.

## Validation

[CI](.github/workflows/validate.yml) runs `actionlint` and validates all five preset files and this repository's `renovate.json` with `renovate-config-validator`.
Check each consuming repository's Renovate configuration with the validator.
