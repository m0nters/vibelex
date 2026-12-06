# Dependency and runtime rules

## Supported runtime

- Use Node 22. `.nvmrc` contains `22`.
- `package.json` declares `>=22.12.0 <23` because Vite 7 requires Node 22.12 or newer and the locked `i18next-parser@9.3.0` dependency declares Node 18, 20, or 22.
- Do not use Node 26 for the test baseline. Its experimental Web Storage global conflicts with this jsdom setup unless a `--localstorage-file` is supplied.
- Use the npm version shipped with the selected Node 22 installation unless the task requires an npm change.

## Important locked tools

The current lockfile resolves these primary tools and libraries:

| Area | Package | Locked version |
| --- | --- | --- |
| UI | React and React DOM | 19.2.0 |
| Build | Vite | 7.1.12 |
| Tests | Vitest | 4.1.0 |
| Tests | jsdom | 27.0.1 |
| Tests | Testing Library React | 16.3.2 |
| Language | TypeScript | 5.8.3 |
| Styling | Tailwind CSS | 4.3.0 |
| Routing | React Router DOM | 7.9.4 |
| i18n | i18next | 25.6.0 |

`package.json` contains compatible ranges. `package-lock.json` determines the installed versions.

## Install and update workflow

- Use `npm ci` for a clean checkout and reproducible installs.
- Use `npm install <package>` or `npm install -D <package>` when adding or upgrading a dependency so npm updates both manifests.
- Do not hand-edit dependency entries or delete the lockfile to resolve an install issue.
- Review transitive engine warnings. `@lingual/i18n-check` brings in `i18next-parser@9.3.0`, which is one reason the project targets Node 22.
- Avoid dependency upgrades as part of unrelated feature work. Run the focused tests, the full suite, `npm run lint`, and `npm run build` after a dependency change.

## Diagnosis checklist

When behavior differs between machines, record these values before changing code:

```bash
node --version
npm --version
npm ls --depth=0
git status --short
```

Confirm that `node` and `npm` resolve to the same Linux or Windows installation. A Windows npm launcher exposed through `/mnt/c` is not a valid Linux project runtime.
