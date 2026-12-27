# Check an Effect project's lint setup

## Update the compiler and linter together

Add the [Renovate preset](renovate.json) after general dependency groups in
`extends`. Replace `COMMIT` with the full commit ID you reviewed in this
repository. Renovate reads the preset when it checks for updates. Project
installs and hooks use the lockfile.

```json
{
  "extends": [
    "config:recommended",
    "group:allNonMajor",
    "github>AlexProgrammerDE/ai-env//tools/effect/v1/renovate#COMMIT"
  ]
}
```

The preset groups `@effect/tsgo`, `oxlint` and `tsrs`. Renovate waits until
at least two can change together. Keep any project-specific exclusions in
the project's own rules. A group can still contain incompatible builds.

For a proposed update, read the supported versions in the patcher's README.
Update all three pins as needed and regenerate the lockfile. In a clean
checkout, run the frozen install, prepare script, lint and typechecks before
starting platform builds. If the patcher rejects a binary, compare the
installed version with the choices in its error. Keep the last working set
until the proposed set passes.

## Test Promise chains

Use the project directory that contains `.oxlint-effect.json` and
`lint/effect-native.mjs`. Install that project's locked dependencies first.
The commands use its copy of Oxlint, including its Effect patch. They leave its
rule severities and excluded paths alone.

From this directory, check one or more projects with Node.js.

```sh
node check.mjs /path/to/app /path/to/tool
```

The fixture accepts recovery with imported Effect and Stream operators, including
aliases, namespace imports and computed properties. It expects a diagnostic on
each line marked `// report`. Local variables and parameters can shadow imports.
An unrelated import or a type-only import does not exempt a call.

## Adopt or refresh the visitor

1. In `lint/effect-native.mjs`, import `{ promiseChain }` from
   `"./promise-chain.mjs"`. Set `create: promiseChain` on the existing
   `no-promise-chain` rule. Keep its `forbidden` message.
2. Run `node sync.mjs /path/to/app --write`. This writes only
   `lint/promise-chain.mjs`, uses the project's Oxfmt when installed and checks
   the fixture. Add both files to any isolated hook test that copies the plugin.
3. Review the diff, run the local lint and test commands, then run
   `node sync.mjs /path/to/app` without `--write` to check for drift.
4. Commit the generated file with the adapter and local regression test.
   Contributors can lint offline after installing the project's dependencies.
   Nothing downloads the visitor at install time or in a Git hook.

Keep the v1 adapter compatible with existing projects. Test a new visitor against
a small tool and an application before changing other copies.
