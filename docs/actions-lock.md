# GitHub Actions dependency updates

This repository records action dependencies in `.github/workflows/actions.lock`.

- Add `github>gkzz/renovate-config:actions-lock.json5` to your Renovate configuration's `extends` list. See [this repository's configuration](../renovate.json5) for an example.
- Use the version set in the preset's `constraints.ghActionsLock` for your verification workflow's `gh extension install --pin` command. Keep both pins in sync when updating the extension.
- Before merging the first Renovate action update, check that it also updates the lockfile.
- Review the workflow changes and resolved commits before merging.
- The verification workflow checks the lockfile on pull requests, pushes to `main`, and manual dispatches.

## Migrate from the JSON preset

The shared repository publishes both [`actions-lock.json5`](../actions-lock.json5) and the legacy [`actions-lock.json`](../actions-lock.json) on `main`. The legacy file remains available during migration.

1. In each repository that uses `github>gkzz/renovate-config:actions-lock`, replace it with `github>gkzz/renovate-config:actions-lock.json5` in `extends`.
2. Check that the verification workflow uses the version in `constraints.ghActionsLock`, then merge the migration PR.
3. After all consumer migration PRs have merged, remove `actions-lock.json` and its CI validation entry in a follow-up PR in `gkzz/renovate-config`.

For setup and manual changes, follow the official documentation:

- [Install the extension and generate or update the lockfile](https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies).
- [Verify the lockfile and troubleshoot errors](https://github.com/github/gh-actions-lock#readme).

Before adding local composite actions with action dependencies, follow the official guide's
[local action instructions](https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies#3-generate-the-lockfile).

## Check the vee digest preset

After upgrading Renovate or gh-actions-lock, run this command from the repository root with the validation image available locally.

```sh
image=$(sed -n 's|.*uses: docker://\(ghcr.io/renovatebot/renovate:.*\)|\1|p' .github/workflows/validate.yml)
docker run --rm -i --network none --pull=never \
  -v "$PWD/vee-shared.json5:/work/vee-shared.json5:ro" \
  -v "$PWD/.github/workflows/actions.lock:/work/.github/workflows/actions.lock:ro" \
  -w /usr/local/renovate --entrypoint node "$image" \
  --input-type=module < tests/vee-shared.mjs
```

The test uses Renovate's RE2 manager on the current lockfile and runs digest replacements on temporary fixtures.
It imports internal Renovate modules, so check the imports when upgrading the image.
