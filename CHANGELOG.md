# Changelog

## 0.25.0

- A new default look: plain grey neutrals with the brand colour the only hue, flat surfaces, text fields in their surface's own colour, finer hairlines and softer shadows. Box and dialog headers and footers lie on the box's own colour, and a strip of the brand colour runs along the top of `S.main`'s bar.
- The current row of a nav or menu sits on a pill tinted with the brand colour, with a short brand bar at its edge and its icon in full brand colour; rows show a band under the pointer.
- Filled buttons rise a pixel under the pointer, and selected text and the text cursor take the brand colour.

## 0.24.0

- `S.list`: a list of reactive rows, drawn as you like, that keeps the user's place as rows come and go, groups them under headings, and loads a long list bit by bit as the user scrolls, starting over for a new search.
- `S.table`: a list of rows under column headings, sorted by tapping a heading, optionally filtered and grouped, with rows that are links or buttons and a `+` to add one.

## 0.23.3

- Pressing a tooltip's anchor (a button, a nav row) hides its tip at once, and it stays hidden until the pointer leaves and comes back, as native tooltips do.
- Fixed: an auto-growing `S.textarea` cut off text set from code or while hidden, until edited.

## 0.23.2

- Fixed: typing in an auto-growing `S.textarea` capped by a `max-height` could scroll its text, moving the caret's line up on every keystroke, and could make the page around it jump.
- Fixed: an auto-growing `S.textarea` without a `prefix`/`suffix` didn't grow with its text, but stayed a few rows tall and scrolled.

## 0.23.1

- Fixed: an auto-growing `S.textarea` could jump between line counts while typing near a line's end, or show a scrollbar it didn't need.
- `S.main({ navResizable: true })` lets the user resize the nav sidebar by dragging the hairline beside it, or with the arrow keys.
- Fixed: arrowing through an `S.autocomplete` list didn't scroll it, so the highlighted row could move out of sight.
- Fixed: on a narrow shell, navigating between screens rebuilt the top bar's trailing slot even when the same content stayed in it, so a stateful `menu` — a search box, say — lost its focus and caret mid-navigation.

## 0.23.0

- `S.main({ alignment })` says where the open columns sit when they don't fill the content area: `"center"` (the default, as before), `"left"`, `"right"` or `"spaced"` — the leftover room shared out evenly beside and between the columns.

## 0.22.2

- Fixed: an auto-growing `S.textarea` came out two pixels short of its text, so it could scroll by that much, showing a scrollbar or nudging the text when the caret reached the last line. It now grows to exactly its text, and scrolls only once a `max-height` caps it.

## 0.22.1

- An `S.textarea` now fills a field it is told the height of (`attrs: "h:20rem"`), with or without a `prefix`/`suffix` — what a chat composer filling its panel wants. A field left to size itself is unchanged.
- Fixed: a `S.textline` or `S.textarea` without a `prefix`/`suffix` gained an extra layout box in 0.21, which swallowed a height set on the field. It lays out as it did before again.

## 0.22.0

- **Breaking**: `S.autocomplete` now filters on word beginnings instead of substrings: every whitespace-separated term has to start a word of the label, in any order — `pal se` finds "Palette search", `ette` finds nothing. Pass `match` for a filter of your own (`S.matchWords` is the default, to compose with).
- Emptying an `S.autocomplete` now clears its selection instead of springing back to the last one, as free text may be no text. Mark the field `required` to forbid that; `allowCustom: false` keeps reverting, as only the options can be committed there.
- Escape in an `S.autocomplete` now only hides the suggestion list, leaving what you typed alone.
- Fixed: committing free text that spells out an option's label now selects that option, rather than storing the label as a custom value.
- Fixed: a dialog opened on top of another could render behind it, leaving focus (and typing) in a dialog that wasn't on screen. Dialogs now state their stacking layer instead of leaving it to the order they were drawn in, and only the top one takes focus.

## 0.21.0

- `S.textline` and `S.textarea` take a `prefix` and a `suffix` slot, drawing content inside the control — a search glyph, a unit, a clear or send button. On a textarea they sit against the bottom edge.

## 0.20.0

- **Breaking**: a button only shows a tooltip when given a `tooltip`; an `ariaLabel` is no longer shown on hover.
- An icon button's `tooltip` doubles as its `ariaLabel`, so naming a glyph takes one option instead of two.

## 0.19.0

- `S.button` and `S.iconButton` take a `tooltip`, so a tip no longer needs a wrapper element and an `S.addTooltip` call. An icon button shows its `ariaLabel` on hover unless told otherwise (`tooltip: false` for none), and a `key` is appended to the tip.
- A disabled button now shows its tooltip — the one place there is to say why it is disabled.

## 0.18.4
- A `click` handler or an `S.form`'s `submit` that returns a promise now puts its button to work while that promise is pending: a spinner after the label, and clicks and Enter bouncing off, so a slow save can't be started twice. Add `.s-busy` yourself for a wait that isn't a promise.
- Dialogs are now announced as dialogs to screen readers, and named by their header.
- Fixed: Tab could walk out of an open dialog into the page behind it.

## 0.18.3

- `S.autocomplete`'s suggestion list now floats free of the field, so a dialog or a scrolling column can no longer clip it or grow a scrollbar around it. It hangs off whichever side has the room and follows the field as things move. **Breaking** for CSS overrides: the list is `.s-ac-menu`, no longer nested in `.s-ac`.
- Floating menus and tooltips now follow their anchor when the page scrolls or the anchor moves (a dialog opening, a panel sliding in), instead of being left behind. A tooltip hides once its element scrolls out of view or its panel slides away.
- Fixed: inline `code` and `pre` blocks on a `tonal` or `outlined` surface were tinted in the very colour they are written in, leaving them unreadable.

## 0.18.2

- Closing a panel now plays its opening backwards: the column fades out while riding along beside the panel it stood on — sliding back off a phone screen, following the columns as they re-centre — instead of fading in place.
- Fixed: a closing panel was removed by a fixed timer rather than at its fade's true end, cutting the animation short when slowed down (as with DevTools' slowed animations).
- Panel slides are much lighter: they animate a GPU-composited transform instead of `left`, roughly halving the main-thread rendering work per transition even without a GPU, so transitions stay smooth with heavy panel content.
- Fixed: a page shorter than the viewport (like during load) tiled the background wash into horizontal bands instead of showing it once.

## 0.18.1

- Panel transitions reworked: a new panel now slides in from beside the column it opens over, fading in as it arrives (or once its content stops `loading`); a closing one fades out where it stood, beneath the rest; and every sideways move shares one duration and easing, so columns travel as one.
- Columns hug the content area's left edge while panels sit crowded out to the left, keeping neighbouring panels seamless as they move (a run with nothing to its left still centres).

## 0.17.3

- Fixed: long breadcrumb could still break some action button layouts.

## 0.17.2

- Fixed: a `replace` navigation (`replacePanel`, `$panel.open(href, "replace")`, `data-panel=replace`) now replaces the browser history entry as well, instead of pushing a new one. A route that only redirects — `/` settling on the app's real start screen, a just-saved record taking its form's place — no longer leaves an entry that traps the back button in a redirect loop.

## 0.17.1

- Fixed: a tooltip whose anchor was removed from the page could stay on screen until the next scroll or tooltip.

## 0.17.0

- Menu items take a `tooltip` option, shown on hover or keyboard focus. A nav row (`S.main`'s sidebar, `S.menu`) now tells its `key` in that tooltip instead of beside its label; dropdown and context menus keep the hint at the row's end.
- Columns are now as wide as the 540px cap allows: the content area divides into the *fewest* columns of at most 540px, rather than the most of at least 360px.

## 0.16.0

- New: **keyboard shortcuts**. Menu items and buttons take a `key` option (`"mod+k"`, `"shift+f2"`, …) that works from anywhere, open menu or not; a menu row shows the combination, a button tells it in its tooltip. `S.bindKey` binds a key with no button to carry it, and `S.formatKey` spells one the way the platform does.
- **`?` shows an overview of the shortcuts that work right now**, given where focus is and what's open — any keypress closes it and still lands. `S.setKeyHelp(false)` turns it off.
- A modal dialog silences the shortcuts bound outside it; `keyboardTransparent` on `S.dialog` leaves them working.
- Closing a dialog now hands focus back to where it was when the dialog opened.
- Fixed: keyboard focus on menu and nav rows had become hardly discernible.
- Fixed: Enter with a modifier held on a focused link now opens a new tab, as the browser would, instead of navigating in place.

## 0.15.0

- **Breaking:** the shell no longer scales the page down when the window is narrower than 360px — it just lays out narrower, as it did before 0.14.0. The CSS `zoom` that did the scaling leaked into app code (rects, pointer coordinates and viewport units all had to be corrected for it), so it wasn't worth the one thing it bought.
- **Breaking:** with it goes the promise that a panel never has to cope with less than 360px. Panels are still sized in columns of 360–540px, but a window can be any width, so aim your layout at 360px — about the narrowest phone still in common use — and let it degrade gracefully below that, rather than assuming a floor.
- Fixed: closing the tab right after parking an unsaved panel could fail to bring that panel back on screen. The guard consulted a flag the layout pass only refreshes on an animation frame, so it could still believe the panel was in view — a race that a busy machine, or a tab already on its way out, would lose.

## 0.14.0

- **Breaking:** `S.main`'s `fullWidth` is gone. The shell now fills the window (instead of growing and shrinking with the columns), and `maxWidth` — which now also works in routed mode — caps and centres the whole shell, bars and sidebar included. Migrate `fullWidth: 1080` to `maxWidth: "1280px"` (the sidebar's 200 included).
- **Breaking:** `$panel.maxWidth` asks for a number of columns now: `"small"` (was `"half"`), `"medium"` (was `"full"`, still the default), the new `"large"`, or `"none"` for the whole content area (replacing `"screen"`). A column is 360–540px — the narrowest that tiles the content area a whole number of times — and the ask is a hard ceiling: a panel is never wider than its column count × 540px.
- **Breaking:** navigating to an already-open panel now closes everything stacked on top of it, instead of parking it. Pinned panels still ride along, and unsaved ones still park.
- Columns that don't fill the content area are centred in it.
- A `replace` or `open` navigation aiming at a path that is already open now applies its usual shape, moving the open panel into place with its state intact — instead of merely returning to it (or, when it was the current panel, doing nothing).
- **`link` on `S.showFloatingMenu` and `S.addContextMenu`**: pass the path or URL the menu stands on, and **Open in new tab** / **Copy link** are prepended above a separator — the entries the browser's own link menu would have offered. The breadcrumbs' menu is built on it.
- A window narrower than 360px shows the 360px layout scaled down to fit, instead of a squeezed one (browsers from before mid-2024 keep the squeeze).
- Top-level content boxes go edge-to-edge below 540px of shell width now, rather than below 640px.
- Fixed: a column's background could meet the page background in a visible step.
- Fixed: `S.select` applied `inputAttrs` to its styled wrapper instead of the `<select>` itself, unlike every other field control.
- The panel holding unsaved work now comes on screen as the tab-close prompt is raised, rather than only after choosing to stay.

## 0.13.0

- **`navWidth` and `fullWidth` on `S.main`** set how wide the nav sidebar and a `"full"` panel are in pixels.

## 0.12.1

- **`$panel.open(path, how?)`** navigates from that panel, exactly as a link inside it would — for the places where navigation can't be a link, like a row's click handler or a keyboard shortcut.
- **Breadcrumbs make better use of the bar.** A crumb keeps its full title whenever there's room; under pressure the longest ones shorten first, and the app menu is no longer squeezed along with them.
- The top bar and footer now keep to the standard page width when the columns grow wider than it.
- Fixed: the columns could end up shifted sideways — by find-in-page, an in-page anchor, a browser extension — with no way back.

## 0.12.0

- **`match` on menu and nav items** claims pages beyond the item's own `href` — a path prefix, or a `(path) => boolean`. While a claimed page is open, the item is highlighted and its branches stay unfolded, cold deep links included.
- **`columns` and `linkNavigation` are live**: change them on a proxied options object (or via a getter) and the shell adapts in place, panels keeping their state.
- Fixed: menu fold state is now kept across remounts, so the phone nav no longer opens with every branch collapsed after visiting a page the menu doesn't hold.
- Fixed: a screen inside a submenu now yields the top bar's second line to the `subtitle`, like top-level nav screens do.
- Fixed: dismissed menus and the phone nav turn `visibility: hidden` once their exit animation ends, so assistive technology no longer sees them while they linger. (Aberdeen ≥ 1.22.0 also removes them from the DOM at that moment.)

## 0.11.0

- **Breaking:** `S.main`'s `stacking` option is renamed **`columns`**: pass `columns: "single"` where you had `stacking: false`, and nothing where you had `stacking: true` (the default, `"auto"`, shows as many columns as fit). Same behaviour, clearer name — it only ever controlled how many columns you *see*.
- **`linkNavigation`** on `S.main` sets what a link without a `data-panel` attribute does: `"push"` (the default), `"replace"`, or `"open"`. Set `"open"` for a conventional app where every click replaces the content rather than stacking on it.
- **`home: null`** leaves the app's name and logo unlinked, for a `title` or `logo` slot holding interactive content of its own.
- Fixed: a link among a panel's `actions` behaved differently by shell width — on a narrow shell (actions promoted into the top bar) it replaced the whole stack instead of opening on top of its panel. It now builds on the panel that declared it at every width.
- Fixed: a wide top-bar `menu` (a search box, say) could squeeze the title and breadcrumbs down to nothing, letting the crumb strip's scroll buttons escape over the ☰. The titles now keep a minimum width, and the menu shrinks past that point instead.
- Fixed: navigating to a page a nav/menu tree doesn't contain folded all of its branches up. The fold state is now left as it was.

## 0.10.1

Fixed: menu links (in `S.menu()`, `S.menuButton()` dropdowns, context menus and the `S.main()` nav sidebar) now open their target as its own panel stack, the way a nav item does, instead of pushing it on top of the panel the menu happens to sit in. Floating menus and the sidebar already behaved this way; an inline `S.menu()` drawn inside a panel didn't. Add `attrs: "data-panel=push"` to an item that should stack instead.

## 0.10.0

**Breaking.** The routed half of `S.main()` — panels, their navigation, the top bar — was reworked from the ground up: breadcrumbs instead of back buttons, panels declaring `title`/`actions` chrome the shell places, pinnable panels, and `$panel.unsaved` (replacing `requestClose`) parking unsaved panels instead of vetoing navigation. Any app built on `routes` needs reworking to match; the README describes the new model.

Also breaking, outside that rework:

- **`S.main`**: the `icon` option is renamed `logo`, and `navPosition: "button"` is gone — the nav collapses by shell width alone. `nav.button` now customizes an icon button, so only `icon`, `ariaLabel` and `attrs` apply.
- **`S.box`**: `close` only takes a function now; `close: true` (close the containing panel) is gone — pass `() => $panel.close()` yourself.
- **`S.panels` and the `Page` type are gone**: routed `S.main()` returns the `PanelStack`, and each route handler gets its own `$panel` (a `Panel`).

New:

- **Submenus**: a nav or menu item with `items` of its own becomes a collapsible tree branch; only the branch holding the current page stays unfolded. **`S.menu()`** draws such a menu in place, outside a dropdown or the shell's sidebar.
- **`S.iconButton()`**: a bare glyph in a square hit area.
- **`S.scrollStrip()`** — the horizontally scrolling row powering the tabs and breadcrumbs — and **`S.revealInStrip()`**.
- **`data-panel`** on a link picks its navigation: `push` (the default), `replace`, or `open`.
- **The nav sidebar follows its highlight**, scrolling the current item back into view.

Fixed: a disabled link-form `S.button`/`S.iconButton` was still keyboard-activatable; unsaved-work tab-close guarding no longer keeps the app out of the browser's back/forward cache.

## 0.9.0

- **`S.closeNav()`** dismisses the collapsed navigation, for custom nav rows that act without navigating. A navigation now dismisses it — and any open menu — by itself.
- **A navigation made before the last one lands is no longer dropped.** Requests queue, each aimed at the stack the one before it was heading for, so two quick Escapes peel two panels.
- **`ancestors`** says what to open beneath a path that arrives cold, for URLs that don't say where they belong. It's keyed by path template like `routes`, so each entry's params are matched and typed from its own key.
- **`S.panels.open(path, beneath?)`** opens a whole arrangement of columns from code, the way a nav item does.

## 0.8.1

- **A closed panel is torn down at once.** Its `A.clean()` hooks used to wait out the exit animation; now only the element lingers to play it.
- **A panel has its width before its draw function runs**, so anything measuring its own box gets a real one from the first frame.
- **`$page.layout` is live.** Change it whenever you like and the column reflows in place, without being redrawn.
- **A reactive `nav.items` no longer rebuilds the shell**, so an item arriving leaves the open panels — and their state — alone.

## 0.8.0

- **Panel-stack navigation.** Give `S.main()` a `routes` table instead of a `content` slot and it takes over navigation, showing as many screens side by side as comfortably fit — one at a time on a phone. See the README.

## 0.7

**Breaking.** The surface model was reduced to two families: **neutral** (`.neutral`) and **accent** (`.primary`/`.danger`/`.success`/`.warning`/`.link`). Apps that only use the high-level `S.*` components need no changes; code that touches surface classes or tokens directly must update.

- **Surface levels gone.** Replace `.base`/`.panel`/`.raised`/`.neutral`/`.nest` with the single `.neutral` class.
- **`.secondary` and `.gradient` gone.** Drop any `s-secondary` colour override. The default button is now `.primary`.
- **Tokens renamed.** `--s-fg` → `--s-text`, `--s-fg-muted` → `--s-muted`, `--s-border` → `--s-faint`. A custom surface now sets `--s-bg`/`--s-text`, where it used to set the `--s-a`/`--s-b` anchors.
- **Tokens removed:** `--s-fg-faint`, `--s-border-strong`, `--s-ink`, `--s-on-accent`, `--s-page`/`--s-panel`/`--s-raised`, `--s-neutral`, `--s-tint`, `--s-glow`, `--s-shadow`, `--s-gradient-surface`.
- **Borders and shadows moved onto surfaces.** Components no longer draw their own; elevation comes from the surface. Pass `.no-shadow` to drop it, or `.shadow`/`.extra-shadow` to add it on any surface.

## 0.6

Nothing breaking.

## 0.5

**Breaking.**

- **Surfaces (`.s-s`) apply their own `border-radius`** — and, for `.tonal` and `.outlined`, their own `border`. Remove any manual declarations, which would otherwise double up.
- **`.s-btn` gets `border:0` by default**, overriding the browser's 2px button border. Custom button-like components that relied on that default should set an explicit border.

## 0.4

**Breaking.**

- **No default export.** Replace `import S from "staffa"` with `import * as S from "staffa"`.
- **`S.button` has no `text` option.** Use `content`, which takes a string or a draw function.
- **The `Content` type is gone.** Use `Slot` instead. The `Styling` type alias is now exported as `Attributes`.
- **`S.buttonChooser` uses `undefined`** instead of `null` for "nothing selected", in `bind` and with `allowDeselect`.
