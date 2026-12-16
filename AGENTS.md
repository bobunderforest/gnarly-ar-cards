## About this file

Principles, patterns, where to look. Not code docs.

Keep out: what specific component does, constant/prop names, per-file behaviour, anything readable from file or going stale with it.
Keep in: which library owns which job, pattern for adding thing of given kind, where it lives, non-obvious rules whose violation breaks silently.
Rule needs example: name one file as reference, never describe it.

AR projects using these packages keep their own AGENTS.md (content, deploy, project config). Rules here are about packages only.

## Working style

- Each recommendation once. No recap section. Ordered steps = one numbered list.
- **No comments.** Intent goes in names: function named for what it does, named variable instead of explained expression, named bool for condition. Line needing comment = code should change. Comments only when asked.
- No build, no dev server, no browser test, no commit/branch. User does those. Only when asked. Stop at lint: `npx eslint <files>` and typecheck.

## Tooling

- TypeScript 7 (`tsc`) for builds and typecheck; package `typescript` is aliased to `@typescript/typescript6` because typescript-eslint loads the TS API and 7.0 ships none. TS 7 lives under alias `@typescript/native`. Never "fix" the alias back; drop it once typescript-eslint supports TS 7.
- ESLint flat config (`eslint.config.mjs`): react-hooks recommended (React Compiler rules) everywhere, Tailwind rules for editor client + editor-ui. Compiler rules flag three.js mutation of hook/state values: move the mutation into a named module-level helper taking the object; hold mutable collections in refs; use `useEffectEvent` instead of a latest-value ref; derive or adjust state during render instead of setState in an effect.

## Packages

- **`@gnarlycode/ar-cards`** owns card format (main entry: pure TS, loadable by Node), card scene renderer (`/scene` entry: R3F) and content Vite plugin (`/vite`). **`@gnarlycode/ar-cards-app`** owns AR runtime: engine, tracking, app shell, audio, dev panel, app Vite plugin. **`@gnarlycode/ar-cards-editor`** owns editor app, API contract, asset pipeline, CLI. **`@gnarlycode/editor-ui`** owns generic editor widgets, knows nothing of cards. Content belongs to the project, never here. Nothing engine-related in `ar-cards`: editor depends on it and must not pull the engine or its license.
- Packages never import project code; cross-package imports by package name only, never a relative path out of a package folder. Engine state reaches card scene through contexts the AR app provides (card found: `packages/ar-cards/src/scene/card-found.tsx`). Editor Node code imports only the main entry: Node can't load `/scene` (TSX).
- Packages build with `tsc -p tsconfig.build.json` to `dist/` (gitignored, never edit), run by `prepare` on install; `pnpm build` rebuilds. Every relative import in packages carries `.ts`/`.tsx`: emit rewrites it to `.js`, an extensionless one breaks Node ESM in `dist/`. Exports carry a `source` condition (TS `customConditions`, Vite `resolve.conditions`, Node `--conditions=source`): linked consumers read `src/` without rebuilding; plain Node and installed consumers get `dist/`. Exception: Vite config loader always takes `dist/`, so a change to a Vite plugin needs `pnpm build`.
- Published publicly to npm under `@gnarlycode`, all in one Changesets `fixed` group: one version, never hand-edit versions. Inter-package deps stay `workspace:*`; publish turns them into exact versions. Tarball = `files` in each package (`dist` + whatever a consumer reads at runtime: `src` for `source` condition and CSS, editor `client/` and folders it imports); a new runtime-read folder goes there too. Linked checkouts hide a missing one: before release, install packed tarballs in an empty project and open the editor. Editor client dev server adds `source` condition only when editor is not under `node_modules` (linked checkout).
- `ar-cards` and `ar-cards-app` list react, three, R3F, drei as peers at project's versions: a mismatch installs a second three and breaks `instanceof`.
- Package code uses `import type` for types and no enums, namespaces or parameter properties: Node runs linked source by type stripping.
- Project = folder with `ar-cards.config.ts` (`defineConfig` from `@gnarlycode/ar-cards-editor/config`), found upward from cwd or given by `--project <dir>`. Editor Node code reads project root + config only through `packages/ar-cards-editor/project/`; own files resolve from its package folder. Project config holds editor-side settings only (port, asset pipeline), each optional over package defaults. Content layout and card defaults are card format, not project config: migrations read them in AR app too, so per-project values would migrate same document differently.

- Trying unreleased code in a project: `pnpm link-project <dir>` (`scripts/local-packages.ts`), never `link:` in a project's package.json. It also links react, three, R3F and drei from here: project's own copies beside linked packages break hooks and `instanceof`, in dev only. Switching clears project's Vite cache, else the old bundled package keeps running.

## Scene

- **React Three Fiber** owns 3D scene. drei for loaders/helpers.
- AR frame drawn by scoped-lighting renderer (`packages/ar-cards/src/scene/scoped-lighting.tsx`, priority `useFrame` inside the AR app's render tick): one render pass for shared layer 0, then one per card on its own layer, sharing depth. three.js applies only lights on camera's layers, so a card's lights (and shadows) affect only that card. Anything meant to light every card (ambient) must enable all layers. Max 29 scoped cards; beyond that cards share layer 29. Layers 30 and 31 belong to shadow catcher pass. Editor (one card, all on layer 0) uses the single-card renderer from same file; anything else there rendering by `useFrame` priority must come after it, else it redraws the scene without the catcher pass.
- Model opting out of catcher shadow: three.js has one shadow map per light, so catchers then draw in second pass where each light's shadow camera sees only remaining casters (`shadow.camera.layers`). Pass runs only when some caster opts out. Reference: `packages/ar-cards/src/scene/shadow-catcher-pass.ts`.
- Card space: image in local XY plane, +Z out of card, long edge about 1 unit (height for portrait, width for landscape). Size and place content in card units.
- Card document objects live in Y-up scene space (card on XZ plane, top edge toward -Z), rotated onto card space once by shared card scene renderer. Never add per-object stand-up rotations; editor and AR must stay in same space.
- Environment lighting procedural (drei `Environment` + `Lightformer`s), no HDRI file: ambient + reflections only, `packages/ar-cards/src/scene/lighting.tsx`, all values from environment settings (`packages/ar-cards/src/settings/environment.ts`, stored in project `content/app-settings.json`, edited in card inspector, shared by all cards). No lighting constants in code. Env map renders once, so it remounts when settings change. Direct light comes from light objects in card documents; new cards get a Sun object from `packages/ar-cards/src/config/card-defaults.ts`.
- Models: one copy per card (`SkeletonUtils.clone`, one object = one parent), mounted on first detection. Size from real geometry, never GLB accessor bounds (exporters write junk). Measure at rest pose only, once per copy: clips change the bounds. Play all clips: Blender exports one clip per animated object. Clips run only while card found; editor counts card as always found. Reference: `packages/ar-cards/src/scene/model.tsx`.
- Hole effect = hollow model below card surface with its inside-only setting on: outside faces draw first, depth only, so camera image stays visible there and inside never shows through near wall. Plain back-face culling is not enough. Hollow model needs faces pointing inward. Never a card-sized mask: it would cover the hole. Reference: `packages/ar-cards/src/scene/inside-only.ts`.
- Editor client renders with same card scene renderer as AR app, so preview matches. Card image there stands in for camera image: draws before all objects without depth, so parts below card surface show over it as on phone.

## Card data

- One folder per card: document JSON + generated marker files. Layout in `packages/ar-cards/src/config/content-layout.ts`; build paths only via `packages/ar-cards/src/card/content-paths.ts`. AR app reads `content/` only through virtual module `virtual:ar-cards/content` from Vite plugin (`packages/ar-cards/src/vite/`), which builds root-absolute globs from layout (virtual modules reject relative globs). Module types: `content-module.d.ts` beside plugin, listed in project tsconfig `types`.
- Schema, component registry, document operations: `packages/ar-cards/src/card/`. Pure TS, no DOM/Node/React; imported by AR app, editor client, editor server.
- Every object has transform; behaviour comes from components, max one per type. New component kind: add type to schema union, definition (defaults + inspector fields) to registry, render case to shared card scene renderer. Inspector builds itself from registry fields; no editor UI per component.
- Editor-wide settings (app URL for QR codes) in project `content/app-settings.json`, schema + QR URL builder in `packages/ar-cards/src/settings/`. QR link = app URL + preload param (name shared with AR app's URL params).
- Lighting and shadows are document data, never code constants: light component (falloff, aim target), Shadow component (cast/receive on models; cast, resolution, softness, area, near/far, bias on lights), Shadow Catcher component (shadow-only horizontal plane in its object's XZ plane; height = object position). Every value in card units; renderer converts to world units each frame from card world scale (distance, near/far, area, and intensity × scale^falloff).
- Directional light direction: toward its aim target (card center or any object, looked up through scene object registry in `packages/ar-cards/src/scene/`), else own rotation (local −Y). Default Sun aims at card center, so moving it moves shadows. Removing an object clears aims at it.
- Unknown/changed fields: bump document version, migrate on read. Never silently reinterpret old documents.
- Cards reference assets by optimized file name; asset fields declared with field kind `asset` in component registry, so usage tracking and drag-drop pick them up automatically. Re-import with same name = update everywhere. Server refuses deleting assets referenced by saved cards.
- Card rename = folder, document id and marker file prefix + target JSON names; server does all in one call.
- Marker source art min 480x640 after centered 3:4 crop (target generator rejects smaller). Landscape upload = rotated target (4:3 crop, stored sideways as portrait); engine still reports pose in upright image frame, so content needs no extra rotation. Editor shows upright copies written beside the sideways files. Uploaded original kept as `_original` in marker folder. Only target JSON + luminance image ship.

## AR app

- `@gnarlycode/ar-cards-app` is the whole runtime AR app: project passes `virtual:ar-cards/content` to its mount function and registers its Vite plugin (content + engine). Package never imports the virtual module itself: dependency pre-bundling cannot resolve it. Project `index.html` provides camera canvas and app root elements.
- **8th Wall engine** owns camera, tracking, camera-feed drawing, camera pose + projection. Never hand-roll tracking or camera math.
- **`packages/ar-cards-app/src/xr8/`** only place touching engine. Rest of app sees `<ImageTarget>` + its context.
- World tracking (SLAM) on: open engine loads `slam` chunk from fixed engine path (`loadChunk` with absolute URL in `packages/ar-cards-app/src/xr8/types.ts`; engine rejects relative chunk URLs, so never via `data-preload-chunks`). World Y up, gravity aligned; starting camera height sets world scale. SLAM tracks camera, not card: hand-held card still relies on image tracking.
- Engine not bundled. Vite plugin (`packages/ar-cards-app/src/vite/`) serves it in dev and emits it into the build at fixed URLs (`src/engine-urls.ts`, shared by plugin and runtime), and adds its script tags to the HTML. Never import engine into bundle, never modify its files. Unused engine features filtered in plugin file list.

## Render loop

- R3F renders from engine `onRender` (`frameloop="never"`), so 3D and camera feed share one tick. Never switch frameloop or add own rAF loop. `advance` takes seconds: R3F derives `useFrame` delta from it, ms gives delta ~16 and breaks smoothing/animation.
- AR frame drawn by the scoped-lighting renderer inside `advance` (one pass per card layer, see Scene).
- Bridge owns R3F camera (`manual`). Never set camera props/projection elsewhere.
- No React `StrictMode`: double effect starts engine pipeline twice.

## Image targets

- Pose events go through name-keyed event bus into latest-pose ref; group snaps to it, except card refound during lost hold: glides from held pose to new pose (frame-rate independent exponential smoothing), snaps once settled. React state only for found/lost, never per-frame pose.
- Appear: content scales in with `easeOutBack` overshoot; after lost hold it scales out with `easeInBack`, then hides (`isFound` false only then). Refound mid scale-out reverses from current scale. Easings: `packages/ar-cards-app/src/anim/easings.ts`.
- Lost: content holds last world pose `LOST_HOLD_SECONDS` before hide (SLAM keeps world pose stable); found within hold cancels hide. `isFound` turns false only after hold. Debug readout shows raw engine events.
- Target name = card id.

## Runtime assets

- Models load on demand: download starts on card's first detection, loading ring as Suspense fallback. Never preload all models at startup. Only exception: `?preload=<card number>` (from card QR code) preloads that one card's models. Which model/song a card uses: its card document, never code.
- Songs: one at a time, decoded `AudioBuffer` + gain node. Never `<audio>` element: iOS allows its `play()` only inside tap, so later card finds stay silent. Same song on next card = no restart. Lost: 3 s grace before fade-out (tracking drops briefly); song counts tracked cards, stops only when none left, switches to other tracked card song if any. Audio context needs user gesture: player queues song, every tap retries unlock (context can re-suspend). `audioSession.type = playback` so iOS silent switch not mute.

## Dev panel

- Dev panel (`packages/ar-cards-app/src/dev/`, `import.meta.env.DEV` only, stripped from build): SLAM + Debug toggles, live store (`useDevSettings`) persisted in localStorage, no reload. SLAM toggle restarts engine pipeline (`disableWorldTracking` only applies before `run`); SLAM chunk always loaded, off = binary with world tracking disabled. Never add URL flags for dev switches; add toggle there. Debug draws plane over detected card (alignment check) + overlay listing tracked cards and found/lost log (red when several tracked: cross-match check).

## Licensing

Open-source engine is MIT. SLAM chunk comes from closed `@8thwall/engine-binary` (limited-use license): attribution mandatory, never hide "powered by" badge, never modify binary. Vite plugin ships the LICENSE files beside the engine. Check permitted use before commercial release.

## Editor

- Editor = Node server (CLI `ar-cards-editor`: start editor, or `optimize [kind]`) + React client served as source by Vite in middleware mode. Client Vite config is inline in server code (`packages/ar-cards-editor/server/client-dev-server.ts`), no config file. Server only writer of project `content/`, writes JSON with `JSON.stringify(..., 2)`; client talks through API contract in `packages/ar-cards-editor/api/`. Node-only code (fs, sharp, target generator) stays in `packages/ar-cards-editor/server/`.
- Asset compression lives once in `packages/ar-cards-editor/asset-pipeline/`, used by editor import and `packages/ar-cards-editor/cli/optimize-assets.ts`. Defaults: `packages/ar-cards-editor/config/asset-pipeline.ts`, overridden in project config; pipeline takes settings as argument, never reads config itself. New asset kind: add to content layout config and pipeline optimizer map; plugin picks it up. Models: gltf-transform (meshopt geometry, WebP textures capped 1024px); goal is frame rate first, file size second, so judge pipeline changes by render cost (vertices, meshes, draw calls), not output size. drei decodes meshopt, three decodes WebP; no KTX2 without adding `KTX2Loader`. Songs: ffmpeg to AAC `.m4a`.
- Marker processing reuses `@8thwall/image-target-cli` internals (deep import, declared types in `packages/ar-cards-editor/server/types/`). Recheck those after CLI upgrade.
- Inspector property rows built from field specs (`property-fields.tsx`): reset arrow + Unreal-style copy/paste (Shift+Right-click copy, Shift+Click paste) on every row (card Id/Title/Song, object name, Parent included), vector row, Transform header (whole transform) and component header (whole component). Clipboard text is Unreal-like (`(X=1.0,Y=0.0,Z=0.0)`, `True`, `None`, quoted strings); paste checks the value fits the field, else rejects. System clipboard first, in-memory fallback when read permission denied. Copy fires on mousedown: Firefox never sends `contextmenu` for Shift+Right-click and always opens its own menu (only `dom.event.contextmenu.shift_suppresses_event` = false in about:config stops it). Reference/asset pastes must name an existing object/asset.
- Editor undo/redo: store keeps document snapshots (generic history in editor-ui `utils/`); every document edit goes through store commit. Rapid edits with same merge key (same object transform, same component field, title, name) within a short window collapse into one step, so drags undo in one go. Server-side actions (save, rename, marker upload, asset import) are not undoable.
- Editor client layout: `app/` (root component, hash routes, API client), one folder per page or feature (`catalogue/`, `card-editor/`, `content-drawer/`, `settings/`). Card editor root holds page, dock and toolbar; panels and their parts get subfolders (`hierarchy/`, `inspector/`, `viewport/`), shared store and shortcuts in `state/`.
- Editor panels (hierarchy, viewport, inspector, content drawer) docked by dockview through editor-ui dock layout (package owns `dockview-react` dependency, layout persistence, fixed tab, theme; editor passes panels, storage key, default layout). React bindings live in `dockview-react` (plain `dockview` is core only since v8). Layout per viewer in localStorage; reset = clear that key. Content drawer panel and store drawer flag mirror each other both ways (status bar, Ctrl+Space, tab close). Viewport panel renders always, so WebGL canvas stays attached when tabbed away. Fresh layout ignores `initialWidth`/`initialHeight`: size groups after adding. Dockview colours come from its CSS variables mapped to editor theme tokens (package `styles/dock.css`); never restyle its classes directly. That mapping stays unlayered and selects `.dockview-theme-dark.editor-dock`: dockview CSS is unlayered and loads after ours, so a layered or single-class override silently loses.
- Editor drag-drop: asset kind travels in drag MIME type (`dragover` cannot read data). Native `<select>` swallows drops: drop targets use editor-ui drop outline class, which disables its pointer events while a matching drag is active (armed) or hovering.

## Editor UI

- Generic editor widgets live in `@gnarlycode/editor-ui` (`packages/editor-ui/`): field row, inputs, scrub field, color picker (react-colorful), vector + transform fields (with whole-transform copy/paste), buttons, segmented control, file button, commit-on-Enter input, clipboard field row, dialog, tree view, tiles, dock layout, inspector sections and headings, hotkeys hook, typed drag channels + drop target hook, undo history, Unreal-like clipboard format + hook. Anything with no card knowledge goes here, not in editor client. Knows nothing of cards: never import `@gnarlycode/ar-cards` or editor code into it; field-spec, store, asset and object wiring stay in editor client (pass specs and values in as props). Layout: one file per component under `components/<group>/`, grouped by meaning: `controls/` (buttons, inputs, select, checkbox, sliders, color), `fields/` (labelled property rows and composites built from controls), `layout/` (dock, sections, headings), `collections/` (tree, tiles), `dialog/`, `feedback/`. New component goes in matching group; new group only when none fits. Styles live in its classes; private helper components get own file beside their user, not re-exported; hooks in `hooks/`, clipboard format in `clipboard/`, pure helpers in `utils/`, CSS in `styles/`; package `index.ts` re-exports. Exported as TS source, no build step.
- Editor styling (client + editor-ui) = Tailwind v4, CSS-first, no config file. Theme tokens owned by editor-ui (`styles/theme.css`, `@theme static`): stock palette, radii and font sizes wiped, editor colours and pixel font sizes named there (new colour or size goes there, not as arbitrary value repeated at call sites); `--spacing` is 1px, so number utilities are pixels (`gap-6` = 6px); rem sizes avoided because editor root font is 13px. Custom font-size names must also be listed in `cns` tailwind-merge extension (`utils/classnames.ts`), else merge mistakes them for colours and drops one. Editor stylesheet is the Tailwind entry and holds only: Tailwind theme + utilities imports (no preflight, it would restyle the whole editor), package stylesheet import, explicit `@source` (client is served from `node_modules` when installed, which auto-detection skips), element defaults (`@layer base`: root font, button, input, select, link). Everything else is utilities in components; repeated patterns become editor-ui components, never new stylesheet classes. Package components rely on editor stylesheet element defaults (button, input, select look), so a new host must provide them. Unlayered rules beat every layer, so never add unlayered rules targeting elements. Classes via `cns` (clsx + tailwind-merge) for conditionals. ESLint (`eslint-plugin-better-tailwindcss`) owns class order, line wrapping and unknown-class check; no prettier Tailwind plugin (it re-joins wrapped class strings, so the two fight). After `eslint --fix`, run prettier, then lint again: prettier re-indents attributes and wrapping follows. CSS files in package `styles/` only for what utilities can't (pseudo-elements, attribute-driven clipboard flash, third-party class overrides), inside `@layer components`. Floating UI (color popover) portals to body with fixed positioning: inspector scrolls and dock panels clip.

## Where things live

| Kind                                                                   | Location                                   |
| ---------------------------------------------------------------------- | ------------------------------------------ |
| Card schema, component registry, document ops, content paths           | `packages/ar-cards/src/card/`              |
| Card format config (content layout, card defaults)                     | `packages/ar-cards/src/config/`            |
| App + environment settings schema                                      | `packages/ar-cards/src/settings/`          |
| Reusable 3D pieces (card scene renderer, models, lighting, indicators) | `packages/ar-cards/src/scene/`             |
| Content Vite plugin + virtual module types                             | `packages/ar-cards/src/vite/`              |
| AR app: engine bridge, tracking, cards, audio, dev panel               | `packages/ar-cards-app/src/`               |
| Engine files Vite plugin                                               | `packages/ar-cards-app/src/vite/`          |
| Editor API contract (routes, payload types)                            | `packages/ar-cards-editor/api/`            |
| Editor config (server, asset pipeline, project config API)             | `packages/ar-cards-editor/config/`         |
| Project root + config loading                                          | `packages/ar-cards-editor/project/`        |
| Editor backend (fs store, marker processing, HTTP, client dev server)  | `packages/ar-cards-editor/server/`         |
| Editor UI (catalogue, scene editor, content drawer)                    | `packages/ar-cards-editor/client/`         |
| Model + song compression (Node)                                        | `packages/ar-cards-editor/asset-pipeline/` |
| CLI                                                                    | `packages/ar-cards-editor/cli/`            |
| Generic editor widgets                                                 | `packages/editor-ui/`                      |
