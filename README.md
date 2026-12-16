# AR Cards

AR app, card format, scene renderer and editor for image-tracked AR card projects.

| Package                       | What it is                                                                                                                          | Used by a project as |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `@gnarlycode/ar-cards`        | Card schema, components, document helpers, content layout; `/scene` card scene renderer (React Three Fiber); `/vite` content plugin | dependency           |
| `@gnarlycode/ar-cards-app`    | The AR app: 8th Wall tracking, card rendering, songs, dev panel; `/vite` plugin for content and engine files                        | dependency           |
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

1. Use Node 22.18 or newer (the editor loads `ar-cards.config.ts` directly). Install the packages, and allow sharp's install script (the editor's image processing). In `pnpm-workspace.yaml`: `allowBuilds: { sharp: true }`.

   ```bash
   pnpm add @gnarlycode/ar-cards-app react react-dom three @react-three/fiber @react-three/drei
   pnpm add -D @gnarlycode/ar-cards-editor vite @vitejs/plugin-react
   ```

2. Add `ar-cards.config.ts` at the project root:

   ```ts
   import { defineConfig } from '@gnarlycode/ar-cards-editor/config'

   export default defineConfig({})
   ```

3. Register the app plugin in `vite.config.ts`. It provides the project's content, serves the 8th Wall engine files in dev, adds them to the build and puts their script tags in the page:

   ```ts
   import { defineConfig } from 'vite'
   import react from '@vitejs/plugin-react'
   import { arCardsApp } from '@gnarlycode/ar-cards-app/vite'

   export default defineConfig({ plugins: [react(), arCardsApp()] })
   ```

   Serve the project from the domain root: engine URLs are absolute. Phones need HTTPS for camera access.

4. Add `vite/client` and `@gnarlycode/ar-cards-app/content-module` to tsconfig `types`.
5. Put the camera canvas and app root in `index.html`, before the module script:

   ```html
   <canvas id="camerafeed"></canvas>
   <div id="app"></div>
   <script type="module" src="/src/main.tsx"></script>
   ```

6. Start the app in `src/main.tsx`:

   ```ts
   import { mountArCards } from '@gnarlycode/ar-cards-app'
   import * as content from 'virtual:ar-cards/content'
   import '@gnarlycode/ar-cards-app/styles.css'

   mountArCards({ content })
   ```

7. Run `ar-cards-editor` (or `ar-cards-editor optimize [model|song]`) from the project root, or pass `--project <dir>`.

For a different app shell, skip `ar-cards-app` and use `@gnarlycode/ar-cards` directly: `arCardsContent()` from `/vite`, and `CardScene` from `/scene` wrapped in `CardFoundProvider` fed by your own tracking.

## Testing a change in a project before publishing

From this repo, point a project at the local packages, then restart its dev server and editor:

```bash
pnpm link-project ../my-ar-project
```

- After changing package code, run `pnpm build` here; the project's dev server reloads. Editor UI changes show up without a build. Restart the editor after changing its server code.
- Only the project's `node_modules` changes, nothing to commit. `pnpm build` in a linked project ships the local code, so unlink before deploying.
- `pnpm install` in the project puts the npm versions back; link again after it.

```bash
pnpm unlink-project ../my-ar-project
```

## Releasing

All packages share one version (Changesets `fixed` group) and publish publicly to npm under `@gnarlycode`.

```bash
pnpm changeset          # describe a change and its bump
pnpm version-packages   # apply pending changesets: versions + changelogs
pnpm release            # build and publish what is not on npm yet
```

Publishing needs `npm login` as a member of the `gnarlycode` npm organization.

## Structure

```
packages/
  ar-cards/           card format, /scene renderer, /vite content plugin
  ar-cards-app/       AR app: 8th Wall bridge, tracking, songs, dev panel, /vite plugin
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

## License

The packages are MIT-licensed. `ar-cards-app` depends on the MIT-licensed 8th Wall engine and on its SLAM module, which comes from the 8th Wall Distributed Engine Binary under a limited-use license that requires attribution; see its [permitted use FAQ](https://8thwall.org/docs/migration/faq#distributed-engine-binary-license-and-permitted-use). The Vite plugin ships the license files with every build.
