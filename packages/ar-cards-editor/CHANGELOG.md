# @gnarlycode/ar-cards-editor

## 0.1.2

### Patch Changes

- Play model animations in the card editor. Model size is measured once at the rest pose, so editing it while an animation plays no longer shifts the model.
- Add an "Inside only" model setting for hole effects: the outside of a hollow model stays invisible and hides what is behind it. Card documents move to version 4. The editor now shows parts below the card surface over the card image, as the phone does.
- Add "On catcher" to a model's Shadow component: when off, the model casts no shadow on shadow catchers but still shadows itself and other models. Add "Enabled" to the Shadow Catcher. Card documents move to version 5.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @gnarlycode/ar-cards@0.1.2
  - @gnarlycode/editor-ui@0.1.2

## 0.1.1

### Patch Changes

- Fix the installed editor failing to load its UI, saving app settings in a project without content, and `optimize` crashing when there are no source files. Require Node 22.18 or newer.
- @gnarlycode/ar-cards@0.1.1
  - @gnarlycode/editor-ui@0.1.1
