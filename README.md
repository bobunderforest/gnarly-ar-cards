# AR Cards

Card format, scene renderer and editor for image-tracked AR card projects.

| Package                       | What it is                                                                                                                          | Used by a project as |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `@gnarlycode/ar-cards`        | Card schema, components, document helpers, content layout; `/scene` card scene renderer (React Three Fiber); `/vite` content plugin | dependency           |
| `@gnarlycode/ar-cards-editor` | Card editor (Node server + React client), asset pipeline, `ar-cards-editor` CLI                                                     | devDependency        |
| `@gnarlycode/editor-ui`       | Generic editor widgets, used by the editor                                                                                          | (internal)           |

## Development

```bash
pnpm install       # also builds packages/*/dist
pnpm build         # rebuild dist (needed after changing the Vite plugin)
pnpm typecheck
pnpm lint
```

## Using it in a project

1. Install the packages, and allow sharp's install script (the editor's image processing). In `pnpm-workspace.yaml`: `allowBuilds: { sharp: true }`.

   ```bash
   pnpm add @gnarlycode/ar-cards
   pnpm add -D @gnarlycode/ar-cards-editor
   ```

2. Add `ar-cards.config.ts` at the project root:

   ```ts
   import { defineConfig } from '@gnarlycode/ar-cards-editor/config'

   export default defineConfig({})
   ```

3. Register the content plugin in `vite.config.ts` (`arCardsContent()` from `@gnarlycode/ar-cards/vite`) and add `@gnarlycode/ar-cards/content-module` to tsconfig `types`. Read cards, markers and assets from `virtual:ar-cards/content`.
4. Render cards with `CardScene` from `@gnarlycode/ar-cards/scene`, wrapped in `CardFoundProvider` fed by the project's tracking.
5. Run `ar-cards-editor` (or `ar-cards-editor optimize [model|song]`) from the project root, or pass `--project <dir>`.

To work on these packages and a project together, link the project to a checkout (`link:../ar-cards/packages/ar-cards`, same for the editor) and give Vite `resolve.dedupe` for react, react-dom, three, @react-three/fiber and @react-three/drei: linked packages resolve dependencies from this repo, and two copies break hooks and `instanceof`. While linked, a project can read package source instead of `dist/` by adding the `source` condition: tsconfig `customConditions`, Vite `resolve.conditions`, and `node --conditions=source` for the CLI.

## Releasing

All three packages share one version (Changesets `fixed` group) and publish publicly to npm under `@gnarlycode`.

```bash
pnpm changeset          # describe a change and its bump
pnpm version-packages   # apply pending changesets: versions + changelogs
pnpm release            # build and publish what is not on npm yet
```

First release needs an npm organization named `gnarlycode`, `npm login` as a member, and a license (`license` field in each package plus a `LICENSE` file).

## Structure

```
packages/
  ar-cards/           card format, /scene renderer, /vite content plugin
  ar-cards-editor/
    server/           Node backend: card files, marker processing, asset library, API
    client/           editor UI: catalogue, scene editor, content drawer
    api/              editor API contract
    config/           project config API, editor and asset pipeline defaults
    project/          project root discovery and config loading
    asset-pipeline/   model and song compression
    cli/              ar-cards-editor command
  editor-ui/          generic editor widgets and property clipboard
```
