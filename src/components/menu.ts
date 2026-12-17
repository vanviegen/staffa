import A from "aberdeen";
import { matchCurrent, current as currentRoute, go } from "aberdeen/route";
import { type Slot, type Attributes, drawSlot, followAnchor, mountPortal, focusFirst } from "../core.js";
import { menu as menuIcon, chevronRight, externalLink as newTabIcon, link as linkIcon } from "../icons.js";
import { button, type ButtonOptions } from "./button.js";
import { toast } from "./toast.js";
import { addTooltip } from "./tooltip.js";
import { bindKey, formatKey } from "../keys.js";

/**
 * A clickable item in a menu or sidebar nav.
 *
 * **Tip:** set `href` and call Aberdeen's `interceptLinks()` once at app
 * startup for SPA-style navigation. When `href` is set, the item is
 * automatically highlighted as active whenever the current URL matches it
 * (via {@link matchCurrent}).
 */
export interface MenuItem {
	/** Label text or draw function. Strings are rendered as rich text. */
	label: Slot;
	/** Leading icon drawn before the label. */
	icon?: Slot;
	/** Click handler. */
	click?: (e: Event) => void;
	/**
	 * Render as a link (`<a>`) pointing here. Pairs naturally with
	 * `interceptLinks()` — the item is highlighted automatically when the URL
	 * matches, and scrolled into view if its list had scrolled it out.
	 *
	 * Under routed `S.main()` the link carries `data-panel=open`: a menu row
	 * leads elsewhere in the app, so its target arrives with its own stack of
	 * columns rather than on top of whatever panel the menu was drawn in. Pass
	 * `attrs: "data-panel=push"` for a row that should stack instead.
	 */
	href?: string;
	/**
	 * A keyboard shortcut that activates this item: `"mod+k"`, `"f2"`, a bare
	 * `"?"`. The spelling, and which keystrokes are yours to take, are
	 * documented on {@link bindKey}. In a dropdown or context menu the
	 * combination shows at the right end of the row (not on a touch device); a
	 * nav row — `S.main`'s sidebar, {@link menu} — keeps its label clean and
	 * tells it in its {@link MenuItem.tooltip | tooltip} instead. Either way
	 * it reaches screen readers as `aria-keyshortcuts`, and the `?` overview
	 * ({@link showKeyHelp}) lists it under the item's label. Activating runs
	 * `click` with the `KeyboardEvent` and follows `href` as a fresh navigation
	 * to it — the target getting its own panel stack, as a nav item's does.
	 *
	 * The shortcut works with the menu shut — rather the point of one on a
	 * dropdown or context menu — for as long as whatever owns the items is
	 * drawn: the {@link menu}, {@link menuButton} or {@link addContextMenu}
	 * call, or `S.main`'s `nav`. (The bare {@link showFloatingMenu} binds
	 * nothing: its menu exists only while it is up.) A disabled item's key is
	 * not bound.
	 */
	key?: string;
	/**
	 * A tooltip for this item, shown on hover and keyboard focus. A string
	 * renders as rich text. In a nav, the item's `key` is shown underneath it,
	 * behind a subtle separator (see {@link MenuItem.key}).
	 */
	tooltip?: Slot;
	/**
	 * Pages this item claims *beyond* its own `href`: a string claims that path
	 * and everything under it (`"/mail"` claims `/mail/…`, not `/mailbox`), a
	 * function is asked with the current path. While a claimed page is current,
	 * the item is highlighted and the branches above it stay unfolded — for the
	 * detail screens a menu has no row of their own: the `/thread/[id]` a
	 * notification lands on, an icon's page under the gallery's row. Claims work
	 * from the first paint, so cold deep links are covered too.
	 */
	match?: string | ((path: string) => boolean);
	/** `target` for the link (`_blank`, etc.). Only meaningful with `href`. */
	target?: string;
	/** Disables the item. */
	disabled?: boolean;
	/** Aberdeen attr/style string on the item element. */
	attrs?: Attributes;
	/**
	 * Child entries, which turn the item into a collapsible **branch** of a
	 * tree. Only the branch holding the current page is expanded; navigate to
	 * another page in the menu and it folds back up. (Navigating to a page the
	 * menu doesn't hold *anywhere* leaves every fold as it was: there is no
	 * better answer to fold up to.) Clicking a branch *selects* rather than
	 * toggles: it follows the item's own `href`, or failing that the first
	 * linked leaf below it — which is what expands it. A branch with no link
	 * anywhere below it falls back to plain open/close toggling.
	 *
	 * Expanding is not selecting: a branch click never counts as picking an
	 * item (see `onLeafSelect` on {@link menu}), so on a phone the nav stays up
	 * while a section unfolds.
	 */
	items?: MenuEntry[];
}

/** A visual divider between groups of items. */
export interface MenuSeparator {
	separator: true;
}

/**
 * An entry in a menu or sidebar nav list. Three forms:
 * - `MenuItem` — a clickable/linkable row with label and optional icon.
 * - `MenuSeparator` — a visual divider (`{ separator: true }`).
 * - A slot (string or draw function) — renders custom content (section header,
 *   avatar, search box, …). Skipped by keyboard navigation.
 */
export type MenuEntry = MenuItem | MenuSeparator | Slot;

/** Options for {@link menuButton} and {@link MainOptions.nav}. */
export interface MenuOptions {
	/** Items shown in the dropdown or sidebar nav. */
	items: MenuEntry[];
	/**
	 * Customize the trigger button rendered by {@link menuButton}. Defaults to a
	 * `☰` icon button. The `click` handler is managed internally.
	 *
	 * When used as a `nav` in `S.main()`, this also customizes the ☰ the sidebar
	 * collapses into — which is an {@link iconButton}, so only `icon`,
	 * `ariaLabel` and `attrs` apply there.
	 */
	button?: ButtonOptions;
	/** Aberdeen attr/style string on the floating dropdown panel. */
	dropdownAttrs?: Attributes;
}

/** Options for {@link menu}. */
export interface MenuListOptions {
	/**
	 * The entries: items, separators, custom slots — and collapsible branches,
	 * via {@link MenuItem.items}.
	 */
	items: MenuEntry[];
	/**
	 * Run when a **leaf** item is activated. A branch expanding is not a
	 * selection, so it doesn't run this — which is what lets a menu that
	 * dismisses itself on selection stay up while a section unfolds.
	 */
	onLeafSelect?: () => void;
	/** Aberdeen attr/style string on the list element. */
	attrs?: Attributes;
}

/** Options for {@link showFloatingMenu}. */
export interface FloatingMenuOptions {
	/** Items to show. */
	items: MenuEntry[];
	/** Element to anchor the menu to (positioned just below it, flips up if needed). */
	anchor: HTMLElement;
	/**
	 * Position the menu at this viewport point (e.g. a pointer location) instead
	 * of just below the anchor. Used by {@link addContextMenu} to open at the
	 * exact click/tap target.
	 */
	at?: { x: number; y: number };
	/**
	 * Also close the menu when the anchor itself is clicked. By default a click on
	 * the anchor is ignored (so a trigger button can run its own toggle), but a
	 * context menu — whose anchor has no click handler — wants the click to close.
	 */
	closeOnAnchorClick?: boolean;
	/**
	 * The link this menu stands on, as a path or URL. A menu that takes over a
	 * link's right-click takes the browser's own link menu away, so it owes the
	 * two entries anyone actually reaches for there: with this set, **Open in
	 * new tab** and **Copy link** are prepended above a separator, where that
	 * menu would have had them. The shell's breadcrumbs use it.
	 */
	link?: string;
	/** Aberdeen attr/style string on the floating panel. */
	dropdownAttrs?: Attributes;
}

/** Options for {@link addContextMenu} — like {@link FloatingMenuOptions}, but
 * the anchor is the element the handler is attached to. */
export type ContextMenuOptions = Omit<FloatingMenuOptions, "anchor" | "at" | "closeOnAnchorClick">;

// Styles shared by the floating dropdown and the sidebar nav. The item styles
// aren't scoped to a container, so `drawMenu` can render into either one.
A.insertGlobalCss({
	// On dismissal (the `.hidden` rule below), `visibility` rides the fade,
	// flipping only at its end: a dismissed menu lingers in the DOM (`destroy=`
	// removes it on a timer), and without this it would spend that time invisible
	// yet still hittable and read by assistive tech. On entry it must flip
	// instantly (`0s` here) instead: a hidden element refuses focus, so the
	// menu's own opening focus() would silently fail mid-fade-in.
	".s-menu-list":
		"position:fixed z-index:350 min-width:10rem display:flex flex-direction:column p:$1 " +
		"r:$s-radius-lg " +
		// The 16px matches the 8px gap `positionMenu` leaves at either window edge, so
		// a menu too wide for the window narrows instead of hanging off the screen.
		"max-width: calc(100vw - 16px); overflow-y:auto max-height:min(80vh,28rem) " +
		"transition: opacity 0.15s, transform 0.15s, visibility 0s;",
	".s-menu-list.hidden":
		"opacity:0 pointer-events:none transform:translateY(-6px) visibility:hidden " +
		"transition: opacity 0.15s, transform 0.15s, visibility 0.15s;",
	// One class for both the `<a>` and `<button>` forms. The scroll-margin keeps a
	// revealed row (the scrollIntoView in `drawLeaf`) clear of the scrollport edge.
	".s-menu-item":
		"display:flex align-items:center gap:$2 w:100% scroll-margin:$2 " +
		"padding: $m2 $2; line-height:1.1 r:$s-radius cursor:pointer text-align:left font-weight:450 " +
		"font-size:0.9em border:0 background:transparent fg:$s-text text-decoration:none " +
		"transition: color 0.12s, background 0.12s, transform 0.12s, text-shadow 0.12s;",
	".s-menu-item:focus-visible:not([aria-current=page]), .s-menu-item:hover:not([aria-disabled=true]):not([aria-current=page])":
		"filter:none color: color-mix(in lab, $s-primary 33%, $s-text);",
	// The pointer's band, which yields to the focus band below where both apply.
	".s-menu-item:hover:not([aria-disabled=true]):not([aria-current=page]):not(:focus-visible)":
		"background: color-mix(in srgb, $s-text 6%, transparent);",
	// The current row: a pill tinted with the accent, which is deepened toward the
	// ink for the label, so it reads on any ground. `filter:none` also keeps the
	// global `a:hover` brighten off it.
	// Its icon takes the accent at full strength, and a short bar of it marks the
	// pill's leading edge.
	".s-menu-item[aria-current=page]": {
		"&":
			"color: color-mix(in oklab, $s-accent, $s-text 25%); background: color-mix(in srgb, $s-accent 13%, transparent); font-weight:600 filter:none position:relative",
		"> .s-menu-icon": "color:$s-accent",
		"&::before": "content:'' position:absolute left:0 top:25% bottom:25% width:3px r:99px background:$s-accent",
	},
	// Arrowing through a list is aiming blind unless the row you are on says so, and
	// a band alone doesn't — the pointer's leaves one too, and the current row wears
	// one already. So: a tinted band, plus the theme's focus ring, inset because a
	// row runs the full width of its list and an outset ring would clip.
	".s-menu-item:focus-visible":
		"outline-offset:-2px background: color-mix(in srgb, $s-accent 14%, transparent);",
	".s-menu-item[aria-disabled=true]":
		"opacity:0.45 cursor:not-allowed pointer-events:none",
	".s-menu-icon": "flex-shrink:0",
	// Icons come out of the set at 24px, towering over a 0.9em dropdown row; riding
	// the font size keeps them in step with the label. Scoped to `.s-menu-list`:
	// `S.main`'s nav rows are built around the icon at the size it was drawn.
	".s-menu-list .s-menu-icon": "display:flex",
	".s-menu-list .s-menu-icon > svg": "width:1.25em height:1.25em",
	// A hairline that fades out at both ends, reading as a grouping cue rather than a
	// divider bar. `hr.` (not just `.`) so this wins over the global hr flow-margin rule.
	"hr.s-menu-sep":
		"border:0 height:1px margin: $1 0.6rem; " +
		"background: linear-gradient(to right, transparent, $s-faint 18%, $s-faint 82%, transparent);",
	// The shortcut hint (see `MenuItem.key`): pushed to the right end of the row, and
	// kept quiet — it is there to be found, not read. In the row's own colour at a low
	// opacity, so it follows the row through hover and the current-page accent.
	".s-menu-key": "margin-left:auto padding-left:$2 font-family:inherit font-size:0.8em opacity:0.55 white-space:nowrap flex-shrink:0",
	// A touch device gets no hint: a row advertising a key there is mostly noise.
	// These describe the *primary* input, so a laptop with a touchscreen keeps its
	// hints. The shortcuts stay bound whatever the device says — a keyboard clipped
	// onto a tablet works, it just isn't advertised.
	"@media (hover: none) and (pointer: coarse)": {
		".s-menu-key": "display:none",
	},
	// A nav row's key rides its tooltip instead (see `drawHints`): a quiet line of
	// its own, under the item's tip content when it has one, split off by the
	// menu's own fading hairline.
	".s-menu-tt-key": "font-family:inherit font-size:0.85em opacity:0.7 white-space:nowrap",
	".s-tt-tip hr.s-menu-sep": "margin: 0.35em 0;",
	// A branch row's fold indicator: a › that turns downward while the branch is open.
	".s-menu-chevron": "margin-left:auto flex-shrink:0 display:flex transition: transform 0.15s ease;",
	// Two `margin-left:auto`s in one row would split the free space between them,
	// stranding the hint in the middle; the hint's is the one that should win.
	".s-menu-key + .s-menu-chevron": "margin-left:0",
	".s-menu-chevron > svg": "width:1em height:1em",
	// A branch is a native <details>: closed content is hidden, not unmounted, so a fold
	// is one attribute flip — no teardown, no sibling redraws — and the browser animates
	// the height via `::details-content` (engines without `interpolate-size` just snap).
	".s-menu-details": {
		"> summary": "list-style:none",
		"> summary::-webkit-details-marker": "display:none",
		"&::details-content":
			"interpolate-size:allow-keywords block-size:0 overflow-y:clip " +
			"transition: block-size 0.15s ease, content-visibility 0.15s allow-discrete;",
		"&[open]::details-content": "block-size:auto",
		"&[open] > summary .s-menu-chevron": "transform:rotate(90deg)",
	},
	// A branch's children: indented one step.
	".s-menu-sub": "display:flex flex-direction:column gap:$1 padding-left:$3",
	// The standalone `menu()` component's list; the rows style themselves.
	".s-menu-inline": "display:flex flex-direction:column gap:$1",
});

/**
 * Draw a list of {@link MenuEntry} items into the *current* element, with
 * arrow-key / Home / End navigation between the focusable items. The single
 * shared primitive behind the floating dropdown ({@link showFloatingMenu}),
 * the sidebar nav in `S.main()`, and the standalone {@link menu} component —
 * call it inside whatever container (`<nav>`, the floating panel, …) you've
 * opened.
 *
 * Items are real `<a>`/`<button>` elements, so Enter/Space activate them and
 * screen readers narrate them natively. An item with `items` of its own is a
 * collapsible branch — see {@link MenuItem.items}.
 *
 * @param items The entries to render.
 * @param onLeafSelect Optional — run when a *leaf* item is activated (used by
 *   the floating menu to close itself on selection). A branch expanding is
 *   not a selection, so it doesn't run this.
 * @param keyHints Print each row's `key` at its right end, as the floating
 *   menus do. Off — any kind of nav — a row tells its key in its tooltip
 *   instead, keeping the resting rows quiet.
 */
export function drawMenu(items: MenuEntry[], onLeafSelect?: () => void, keyHints?: boolean): void {
	// Roving focus via the DOM: query the live item elements on each keypress.
	A("keydown=", (e: KeyboardEvent) => {
		// interceptLinks' own Enter handler preventDefault()s the activation, so no
		// synthetic `click` fires and the click-bound `onLeafSelect` never runs. Close
		// it ourselves, deferred so this keydown finishes navigating first.
		if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && (e.target as HTMLElement).tagName === "A") {
			queueMicrotask(() => onLeafSelect?.());
			return;
		}
		if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
		e.preventDefault();
		const container = e.currentTarget as HTMLElement;
		const els = [...container.querySelectorAll<HTMLElement>(".s-menu-item")]
			.filter((el) => el.getAttribute("aria-disabled") !== "true" && !foldedAway(el));
		if (!els.length) return;
		const cur = els.indexOf(document.activeElement as HTMLElement);
		const dir = e.key === "ArrowUp" ? -1 : 1;
		const next =
			e.key === "Home" ? 0 :
			e.key === "End" ? els.length - 1 :
			cur < 0 ? (dir > 0 ? 0 : els.length - 1) :
			(cur + dir + els.length) % els.length;
		els[next].focus();
	});

	drawEntries(items, {
		onLeafSelect,
		keyHints,
		// Whether the current page is in this menu *at all* — a fact no single
		// branch can tell, and one the fold logic needs (see `drawBranch`).
		// Derived, so branches re-run only when the answer flips.
		$hasCurrent: A.derive(() => anyCurrent(items)),
	});
}

/** What one {@link drawMenu} rendering shares with every row it draws. */
interface MenuCtx {
	onLeafSelect?: () => void;
	keyHints?: boolean;
	$hasCurrent: { value: boolean };
}

function drawEntries(items: MenuEntry[], ctx: MenuCtx): void {
	for (const entry of items) {
		if (typeof entry === "string" || typeof entry === "function") { drawSlot(entry); continue; }
		if ("separator" in entry) { A("hr.s-menu-sep"); continue; }
		if (entry.items) drawBranch(entry, ctx);
		else drawLeaf(entry, ctx);
	}
}

function drawLeaf(entry: MenuItem, ctx: MenuCtx): void {
	// Whether the aria-current scope below has run before: only a *later* run
	// should animate the reveal.
	let drawn = false;
	// `data-panel=open`: a menu row is navigation, not a link in the content, so the
	// panel it was clicked from isn't context to keep — including for an inline `menu()`
	// drawn inside one. `attrs` comes after, so a row can opt into `data-panel=push`.
	const itemEl = A(entry.href ? "a.s-menu-item data-panel=open" : "button.s-menu-item type=button", entry.attrs, () => {
		if (entry.href) {
			A("href=", entry.href);
			if (entry.target) A("target=", entry.target);
			A(() => {
				const first = !drawn;
				drawn = true;
				if (!isCurrent(entry)) return;
				A("aria-current=page");
				// In a list taller than its scrollport (a long sidebar nav), the current
				// row can be scrolled out of sight; bring it back — jumping on the first
				// run, gliding on later ones. rAF, so a fresh row is laid out first.
				requestAnimationFrame(() =>
					(itemEl as HTMLElement).scrollIntoView({ block: "nearest", behavior: first ? "instant" : "smooth" }));
			});
		}
		if (entry.disabled) A("aria-disabled=true");
		if (entry.key) A("aria-keyshortcuts=", formatKey(entry.key, true));
		A("click=", (e: Event) => {
			if (entry.disabled) { e.preventDefault(); return; }
			ctx.onLeafSelect?.();
			entry.click?.(e);
		});
		if (entry.icon) A("span.s-menu-icon", () => drawSlot(entry.icon));
		drawSlot(entry.label);
		drawHints(entry, ctx);
	});
}

/**
 * Last route-derived fold state per linked branch, keyed by its selection href.
 * Module-level on purpose: menus remount (the phone's full-page nav exists only
 * while it is open), and per-mount state would refold every section mid-task.
 */
const foldMemory = new Map<string, boolean>();

function setFold(href: string, open: boolean): boolean {
	foldMemory.set(href, open);
	return open;
}

/**
 * A branch: a native `<details>` folding a sub-list of entries in and out. The
 * children stay mounted whether folded or not, so a fold is a single `open` flip
 * and nothing around it redraws.
 *
 * Clicking the summary row *selects* rather than toggles when there is a page to
 * select (the branch's own `href`, or the first linked leaf below it): it navigates,
 * and the navigation is what unfolds the branch, since a linked branch is open
 * exactly while it holds the current page. Only a branch with no link anywhere below
 * it keeps the native toggle.
 */
function drawBranch(entry: MenuItem, ctx: MenuCtx): void {
	const href = entry.href ?? firstLeafHref(entry.items!);
	// Derived, so the attribute scope below re-runs only when the fold answer flips.
	// When the current page is nowhere in the menu, nothing has an opinion and the fold
	// keeps its last state — kept in `foldMemory` rather than this closure, since menus
	// remount, and keyed on the href so both renderings of the items share one truth.
	const $open = href != null
		? A.derive(() => {
			if (containsCurrent(entry)) return setFold(href, true);
			if (ctx.$hasCurrent.value) return setFold(href, false);
			return foldMemory.get(href) ?? false;
		})
		: null;

	A("details.s-menu-details", () => {
		// For a no-link branch this scope has no subscriptions and never re-runs,
		// which is exactly what leaves the native toggle alone.
		if ($open) A(() => { if ($open.value) A("open=true"); });

		A("summary.s-menu-item.s-menu-branch", entry.attrs, () => {
			if (entry.disabled) A("aria-disabled=true");
			if (entry.key) A("aria-keyshortcuts=", formatKey(entry.key, true));
			A(() => {
				// Current only on its *own* page: when a descendant is current, that row
				// carries the highlight, and two highlights would read as two pages.
				if (isCurrent(entry)) A("aria-current=page");
			});
			A("click=", (e: Event) => {
				if (entry.disabled) { e.preventDefault(); return; }
				if (href != null) {
					// Selecting, not toggling — suppress the native toggle and
					// navigate; deriving `open` from the URL does the unfolding.
					e.preventDefault();
					noteBranchNav(href);
					void go(href);
				}
				entry.click?.(e);
			});
			if (entry.icon) A("span.s-menu-icon", () => drawSlot(entry.icon));
			drawSlot(entry.label);
			drawHints(entry, ctx);
			A("span.s-menu-chevron aria-hidden=true", () => chevronRight());
		});

		A("div.s-menu-sub", () => drawEntries(entry.items!, ctx));
	});
}

/**
 * Whether a row sits inside a closed branch. A closed `<details>` hides its content
 * without unmounting it, so arrow-key navigation must skip it — but not the closed
 * branch's own summary row.
 */
function foldedAway(el: HTMLElement): boolean {
	for (
		let details = el.closest("details");
		details;
		details = details.parentElement && details.parentElement.closest("details")
	) {
		if (!(details as HTMLDetailsElement).open && el.closest("summary")?.parentElement !== details) return true;
	}
	return false;
}

/**
 * Whether any item anywhere in `items` — branches, their leaves, `match` claims — is
 * the current page. Exported because the shell's tagline rule (`taglineFits` in
 * main.ts) must agree with the highlighting.
 */
export function anyCurrent(items: MenuEntry[]): boolean {
	return items.some((entry) =>
		typeof entry !== "string" && typeof entry !== "function" && !("separator" in entry) && containsCurrent(entry));
}

/**
 * Whether this item is the current page: its own `href` matches, or its `match`
 * claims the current path. The single test behind `aria-current`, branch unfolding
 * and {@link anyCurrent}.
 */
function isCurrent(entry: MenuItem): boolean {
	if (entry.href != null && matchCurrent(entry.href)) return true;
	const m = entry.match;
	if (m == null) return false;
	const path = currentRoute.path;
	if (typeof m === "function") return m(path);
	const claim = m.replace(/\/+$/, "") || "/";
	return path === claim || path.startsWith(claim === "/" ? "/" : claim + "/");
}

/** Whether `entry` is the current page itself, or holds it anywhere below. */
function containsCurrent(entry: MenuItem): boolean {
	if (isCurrent(entry)) return true;
	for (const child of entry.items ?? []) {
		if (typeof child === "string" || typeof child === "function" || "separator" in child) continue;
		if (containsCurrent(child)) return true;
	}
	return false;
}

/** The first `href` below `items`, depth-first — what clicking a branch selects. */
function firstLeafHref(items: MenuEntry[]): string | undefined {
	for (const entry of items) {
		if (typeof entry === "string" || typeof entry === "function" || "separator" in entry) continue;
		const href = entry.href ?? (entry.items ? firstLeafHref(entry.items) : undefined);
		if (href != null) return href;
	}
	return undefined;
}

// ─── Keyboard shortcuts ──────────────────────────────────────────────────────

/**
 * A row's shortcut hint and tooltip. In a floating menu the shortcut sits at
 * the right end of the row; a nav row keeps its label clean and tells it in
 * its tooltip instead — under the item's own `tooltip` content, when it has
 * one, behind a subtle hairline. See {@link MenuItem.key}.
 */
function drawHints(entry: MenuItem, ctx: MenuCtx): void {
	const tipKey = ctx.keyHints ? undefined : entry.key;
	// `aria-hidden`: the row already carries the shortcut as `aria-keyshortcuts`,
	// which is what a screen reader reads out — the hint is the sighted half.
	if (entry.key && !tipKey) A("kbd.s-menu-key aria-hidden=true text=", formatKey(entry.key));
	if (entry.tooltip == null && !tipKey) return;
	addTooltip({
		placement: "right",
		tip: () => {
			drawSlot(entry.tooltip);
			if (tipKey) {
				if (entry.tooltip != null) A("hr.s-menu-sep");
				A("kbd.s-menu-tt-key aria-hidden=true text=", formatKey(tipKey));
			}
		},
	});
}

/**
 * Bind the shortcuts of every item in a menu — see {@link MenuItem.key} — for as
 * long as the calling scope lives. The `?` overview lists each binding under its
 * item's label. No `aria-keyshortcuts` here — the rows announce their own.
 *
 * `getItems` is a function rather than the array itself, so that the read happens
 * in this scope and not the caller's: a menu's items are often a reactive array,
 * and subscribing the caller (`S.main()`'s whole shell, say) to it would redraw
 * far more than the menu.
 */
export function registerMenuKeys(getItems: () => MenuEntry[], onSelect?: () => void): void {
	A(() => {
		for (const entry of withKeys(getItems(), [])) {
			bindKey(entry.key!, entry.label, (e) => {
				// Picking a row from the keyboard is still picking a row: any menu that
				// happens to be up steps out of the way, as it would on a click.
				closeFloatingMenu();
				onSelect?.();
				entry.click?.(e);
				if (entry.href != null) followHref(entry.href, entry.target);
			});
		}
	});
}

/**
 * Every item with a key worth binding, branches and their children included. A
 * disabled one is left out rather than bound and ignored, so its combination
 * stays free — and since `disabled` is read here, flipping it rebinds.
 */
function withKeys(items: MenuEntry[], out: MenuItem[]): MenuItem[] {
	for (const entry of items) {
		if (typeof entry === "string" || typeof entry === "function" || "separator" in entry) continue;
		if (entry.key && !entry.disabled) out.push(entry);
		if (entry.items) withKeys(entry.items, out);
	}
	return out;
}

/**
 * Follow a row's `href` from the keyboard. The row may not even be drawn, so this
 * can't just click it — it does what clicking it would: routing an ordinary in-app
 * path, which lands where the row's own `data-panel=open` does (the target getting
 * its own stack of columns, as a nav item's target does), and leaving the links
 * Aberdeen doesn't intercept either — another target, another origin — to the
 * browser.
 */
function followHref(href: string, target?: string): void {
	const url = new URL(href, location.href);
	if (target) window.open(url.href, target, target === "_blank" ? "noopener" : "");
	else if (url.origin !== location.origin) location.href = url.href;
	else void go(href);
}

// ─── Branch navigations ──────────────────────────────────────────────────────
// Menus dismiss themselves when the page navigates — but a branch row navigates in
// order to expand, and dismissing over that would close the menu mid-unfold. So a
// branch click leaves a note of where it is headed; the dismiss checks consume it.

let branchNavPath: string | null = null;

function noteBranchNav(href: string): void {
	try {
		branchNavPath = new URL(href, location.href).pathname.replace(/\/+$/, "") || "/";
	} catch {
		branchNavPath = null;
	}
}

/**
 * Whether the navigation that just landed on `path` was a branch row expanding
 * (consuming the note it left). Internal — used by the floating menu below and
 * by `S.main()`'s collapsed nav.
 */
export function consumeBranchNav(path: string): boolean {
	if (branchNavPath !== path) return false;
	branchNavPath = null;
	return true;
}

// ─── Floating menu ───────────────────────────────────────────────────────────

// At most one floating menu is open at a time. The anchor lives in the options,
// so it's available for positioning and focus-return without extra state.
const $floating = A.proxy<{ opts: FloatingMenuOptions | null }>({ opts: null });

function closeFloating(): void {
	const anchor = $floating.opts?.anchor;
	$floating.opts = null;
	anchor?.focus();
}

/**
 * Whether a floating menu is currently open. Reflects live state (cleared the
 * instant it closes), unlike the DOM — the panel lingers briefly while its
 * `destroy=` transition plays out.
 *
 * @param anchor When given, only reports `true` for a menu opened from *this*
 *   anchor — so a component can ask about its own menu rather than any menu.
 */
export function isFloatingMenuOpen(anchor?: HTMLElement): boolean {
	const opts = $floating.opts;
	return opts != null && (anchor == null || opts.anchor === anchor);
}

/**
 * Close the open floating menu (if any), returning focus to its anchor. With an
 * `anchor`, only closes when the open menu belongs to it, so dismissing your own
 * menu can't steal someone else's.
 */
export function closeFloatingMenu(anchor?: HTMLElement): void {
	if (isFloatingMenuOpen(anchor)) closeFloating();
}

function positionMenu(menuEl: HTMLElement, rect: DOMRect): void {
	const mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
	const vw = window.innerWidth, vh = window.innerHeight;
	const gap = 4;
	let x = rect.left;
	if (x + mw > vw - 8) x = Math.max(8, rect.right - mw);
	let y = rect.bottom + gap;
	if (y + mh > vh - 8 && rect.top - mh - gap >= 8) y = rect.top - mh - gap;
	menuEl.style.left = Math.max(8, x) + "px";
	menuEl.style.top  = Math.max(8, y) + "px";
}

/**
 * The standard entries for the link a menu stands on (see
 * {@link FloatingMenuOptions.link}). "Open in new tab" is a real new tab, so the
 * target arrives cold, exactly as the link middle-clicked would.
 */
function linkItems(href: string): MenuEntry[] {
	return [
		{ label: "Open in new tab", icon: newTabIcon, click: () => { window.open(href, "_blank", "noopener"); } },
		{ label: "Copy link", icon: linkIcon, click: () => void copyLink(href) },
	];
}

/**
 * Copy the link's absolute URL to the clipboard, confirmed with a toast since a
 * silent copy leaves you wondering. `writeText` needs a secure context, so a failure
 * says so rather than lying.
 */
async function copyLink(href: string): Promise<void> {
	const url = new URL(href, location.href).href;
	try {
		await navigator.clipboard.writeText(url);
		toast({ message: "Link copied." });
	} catch {
		toast({ message: "Couldn't copy the link.", type: "danger" });
	}
}

mountPortal(() => {
	const f = $floating.opts;
	if (!f) return;

	const menuEl = A("div.s-menu-list.s-s.neutral.shadow create=hidden destroy=hidden", f.dropdownAttrs, () => {
		// One drawMenu call, not one per section: it owns the container's roving
		// keyboard focus, and two of them would move it twice per keypress.
		drawMenu(f.link != null ? [...linkItems(f.link), { separator: true }, ...f.items] : f.items, closeFloating, true);
	}) as HTMLElement;

	// Capture-phase document handlers replace an invisible backdrop element:
	// any click outside the panel + anchor closes; Escape/Tab close.
	const onClick = (e: MouseEvent) => {
		const t = e.target as Node;
		if (!menuEl.contains(t) && (f.closeOnAnchorClick || !f.anchor.contains(t))) closeFloating();
	};
	const onKey = (e: KeyboardEvent) => {
		if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); closeFloating(); }
	};
	// Close on any navigation the items didn't already close for: custom slot content,
	// or a navigation from elsewhere. A branch row expanding is the one navigation that
	// isn't a hand-over.
	const openedAt = A.peek(currentRoute, "path");
	A(() => { if (currentRoute.path !== openedAt && !consumeBranchNav(currentRoute.path)) closeFloating(); });
	document.addEventListener("click", onClick, true);
	document.addEventListener("keydown", onKey, true);
	A.clean(() => {
		document.removeEventListener("click", onClick, true);
		document.removeEventListener("keydown", onKey, true);
	});

	// At the supplied point when given — the pointer location for a context menu
	// — otherwise below the anchor.
	followAnchor(f.at ? new DOMRect(f.at.x, f.at.y, 0, 0) : f.anchor, (rect) => positionMenu(menuEl, rect));
	// Once it can take focus: the current-page item if there is one, else the
	// first focusable element (covers custom slot content, not just `.s-menu-item`s).
	requestAnimationFrame(() => {
		if (document.body.contains(menuEl)) focusFirst(menuEl, ".s-menu-item[aria-current=page]");
	});
});

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * A menu drawn in place: the same list of rows the floating dropdown and
 * `S.main()`'s sidebar are made of, as a plain component — for a nav of your
 * own, a settings column, a sidebar the shell doesn't draw for you. Items are
 * real links/buttons with arrow-key navigation, `href` items highlight
 * themselves on the current page, and an item with `items` of its own becomes
 * a collapsible branch (see {@link MenuItem.items}): only the branch holding
 * the current page stays unfolded.
 *
 * @example
 * ```ts
 * S.menu({
 *   items: [
 *     { label: "Overview", href: "/docs" },
 *     { label: "Guides", items: [
 *       { label: "Install", href: "/docs/install" },
 *       { label: "Theming", href: "/docs/theming" },
 *     ]},
 *   ],
 * });
 * ```
 */
export function menu(opts: MenuListOptions): void {
	A("nav.s-menu-inline", opts.attrs, () => {
		registerMenuKeys(() => opts.items, () => opts.onLeafSelect?.());
		drawMenu(opts.items, opts.onLeafSelect);
	});
}

/**
 * Open a floating dropdown menu anchored to an element. Portals to
 * `document.body` (never clipped), positions itself (flipping up when there's
 * no room below), and closes on Escape, Tab, item selection, a navigation, or
 * any click outside the panel and anchor. Returns a `close()` function.
 *
 * Menus are usually opened through {@link menuButton} or
 * {@link addContextMenu}; reach for this primitive when you need to trigger a
 * menu from some other event, anchored to an arbitrary element.
 *
 * @example
 * ```ts
 * // An @-mention picker: typing "@" in the input pops up a user menu.
 * const users = ['Alice', 'Bob', 'Charlie', 'Dutley']
 * A("input placeholder=Comment…", () => {
 *   A("keydown=", (e: KeyboardEvent) => {
 *     if (e.key !== "@") return;
 *     S.showFloatingMenu({
 *       anchor: e.currentTarget as HTMLElement,
 *       items: users.map((u) => ({ label: u, click: () => S.alert(`Mentioned ${u}!`) })),
 *     });
 *   });
 * });
 * ```
 */
export function showFloatingMenu(opts: FloatingMenuOptions): () => void {
	$floating.opts = opts;
	return closeFloating;
}

/**
 * Attaches a context menu to the current element: adds a `contextmenu` handler
 * via {@link A} so a {@link showFloatingMenu | floating menu} opens (instead of
 * the browser's own menu) on right-click or long-press. The menu is anchored to
 * the element and closes on Escape, Tab, item selection, or any click outside.
 *
 * @example
 * ```ts
 * import * as icons from "staffa/icons";
 *
 * S.box(() => {
 *   A("#Right-click / long-tap me!");
 *   S.addContextMenu({
 *     items: [
 *       { label: "AI something", icon: icons.sparkles, click: () => ai() },
 *       { label: "Launch missiles", icon: icons.rocket, click: () => launch() },
 *     ],
 *   });
 * });
 * ```
 */
export function addContextMenu(opts: ContextMenuOptions): void {
	// Bound here rather than where the menu is drawn: a shortcut on a context menu
	// is meant to work without right-clicking first (see {@link MenuItem.key}).
	registerMenuKeys(() => opts.items);
	let myEl: HTMLElement | null = null;
	A.clean(() => { if ($floating.opts?.anchor === myEl) closeFloating(); });

	A("contextmenu=", (e: MouseEvent) => {
		e.preventDefault();
		myEl = e.currentTarget as HTMLElement;
		// Anchor at the exact click/tap point, and close on a plain click of the
		// element (it has no toggle handler of its own).
		showFloatingMenu({
			...opts,
			anchor: myEl,
			at: { x: e.clientX, y: e.clientY },
			closeOnAnchorClick: true,
		});
	});
}

/**
 * A button that opens a {@link showFloatingMenu | floating dropdown menu} on
 * click. Keyboard navigation: Arrow Up/Down, Home, End; Escape/Tab to close;
 * Enter/Space activate the focused item natively.
 *
 * **Tip:** set `href` on items and call `interceptLinks()` once at app startup
 * for SPA navigation — active items are highlighted automatically.
 *
 * @example
 * ```ts
 * S.menuButton({
 *   button: { content: "Actions", attrs: ".neutral" },
 *   items: [
 *     { label: "Edit", icon: () => A("#✎"), click: () => edit() },
 *     { separator: true },
 *     { label: "Delete", attrs: "fg:$s-danger", click: () => del() },
 *   ],
 * });
 * ```
 */
export function menuButton(opts: MenuOptions): void {
	registerMenuKeys(() => opts.items);
	let myEl: HTMLElement | null = null;
	A.clean(() => { if ($floating.opts?.anchor === myEl) closeFloating(); });

	button({
		icon: menuIcon,
		// Only label the trigger "Open menu" when it has no visible text of its
		// own — an aria-label would otherwise *hide* that text from AT.
		...(opts.button?.content == null ? { ariaLabel: "Open menu" } : null),
		attrs: ".neutral",
		...opts.button,
		click: (e: Event) => {
			myEl = e.currentTarget as HTMLElement;
			// Toggle: a second click on the same trigger closes the menu.
			if ($floating.opts?.anchor === myEl) { closeFloating(); return; }
			showFloatingMenu({ items: opts.items, anchor: myEl, dropdownAttrs: opts.dropdownAttrs });
		},
	});
}
