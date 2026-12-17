import A from "aberdeen";
import { type Slot, type Attributes, drawSlot, mountPortal, focusFirst, focusables } from "../core.js";
import { button } from "./button.js";
import { buttonGroup } from "./buttonGroup.js";
import { textline } from "./textline.js";
import { bindKey, claimKeyboard, keyboardOwner } from "../keys.js";

/** Options for {@link dialog}. */
export interface DialogOptions {
	/** Slot rendered in the styled header bar. */
	header?: Slot;
	/** Slot rendered in the styled footer bar. */
	footer?: Slot;
	/** Aberdeen attr/style string applied to the dialog panel. A surface — pass modifier classes (e.g. `".warning"`) to recolour it. */
	attrs?: Attributes;
	/** Aberdeen attr/style string applied to the header bar. */
	headerAttrs?: Attributes;
	/** Aberdeen attr/style string applied to the footer bar. */
	footerAttrs?: Attributes;
	/** Aberdeen attr/style string applied to the scrollable content `<div>`. */
	contentAttrs?: Attributes;
	/**
	 * Allow closing via Esc or clicking the backdrop. Defaults to `true`.
	 * May be changed on a proxied options object while the dialog is open
	 * (e.g. lock when form data is dirty).
	 */
	allowCancel?: boolean;
	/**
	 * When `true` (default), the dialog is destroyed when the scope that called
	 * `dialog()` is destroyed.
	 */
	cancelWithScope?: boolean;
	/**
	 * Leave the keyboard shortcuts behind this dialog working, instead of owning
	 * the keyboard the way a modal does. For overlays that inform rather than
	 * interrupt — the `?` shortcut overview is one. Esc still closes it first,
	 * whatever it meant before.
	 */
	keyboardTransparent?: boolean;
	/**
	 * Dialog body. A {@link Slot} whose draw-function receives a `close()` function
	 * — call it to dismiss the dialog programmatically. (A plain string renders as
	 * rich text.)
	 */
	content?: Slot<[close: () => void]>;
	/**
	 * Called when the dialog closes for any reason (explicit `close()`, Esc, or
	 * backdrop click). Useful when you want a side-effect on close but don't need
	 * the Promise returned by {@link dialog}.
	 */
	onClose?: () => void;
}

/** The layer the bottom dialog's backdrop is painted on; each dialog adds two. */
const BASE_Z = 200;

A.insertGlobalCss({
	".s-backdrop": {
		"&": "position:fixed inset:0 z-index:200 display:block background: rgba(0,0,0,0.55); transition: opacity 0.4s ease-in-out;",
		"&.hidden": "opacity:0 pointer-events:none",
	},
	// Border, radius and the deep floating shadow come from the panel's
	// `.s-s.neutral.extra-shadow` surface (see theme.ts). Header and footer lie on
	// its own colour, set off by a single divider, as a box's do.
	".s-dialog": {
		"&":
			"position:fixed z-index:200 top:50% left:50% " +
			"display:flex flex-direction:column " +
			"transform:translate(-50%,-50%) " +
			"min-width:min(20rem,90vw) max-width:min(90vw,44rem) max-height:min(88vh,800px) " +
			"r: $s-radius-lg; overflow:hidden " +
			"transition: opacity 0.2s ease-out, transform 0.2s ease-out;",
		"> header":
			"display:flex align-items:center gap:$2 padding: $2 $3; " +
			"border-bottom: 1px solid $s-faint; font-weight:600 flex-shrink:0",
		"> footer":
			"display:flex align-items:center justify-content:flex-end gap:$2 padding: $2 $3; " +
			"border-top: 1px solid $s-faint; flex-shrink:0",
		"> div": "p:$3 gap:$3 display:flex flex-direction:column overflow-y:auto flex:1 min-height:0",
		"&.hidden": "opacity:0 pointer-events:none transform: translate(-50%, calc(-50% + 20px)); pointer-events:none",
	},
});

const dialogs = A.proxy({} as Record<string,{resolve: (value: void | PromiseLike<void>) => void, opts: DialogOptions}>);
let dialogCount = 0;

// `Object.keys` orders integer-like keys numerically, so the last one is the
// newest dialog — the one on top.
const topDialogId = A.derive(() => {
	const keys = Object.keys(dialogs);
	if (keys.length) return keys[keys.length-1];
});

/** Whether any dialog is currently open (live state, not the lingering DOM). */
export function isDialogOpen(): boolean {
	return topDialogId.value != null;
}

mountPortal(() => {
	// Sorted numerically: the keys are numbers, and left to `onEach`'s default
	// string ordering "10" would sort before "2", putting the tenth dialog
	// before (hence behind) a still-open second one.
	A.onEach(dialogs, ({resolve, opts}, dialogId) => {
		const close = () => { delete dialogs[dialogId]; };

		A.clean(() => {
			// Fires on a normal close and on parent-scope teardown alike.
			opts.onClose?.();
			resolve();
		});

		// Return focus to where it was when this dialog opened, so a keyboard
		// user doesn't lose their place.
		const prevFocus = document.activeElement;
		A.clean(() => {
			if (prevFocus instanceof HTMLElement && document.contains(prevFocus)) prevFocus.focus();
		});

		// Backdrop - hide when not the top dialog
		const overlaid = A.derive(() => topDialogId.value != dialogId);
		const backdropEl = A("div.s-backdrop create=hidden destroy=hidden .hidden=", overlaid, "click=", () => {
			if (opts.allowCancel !== false) close();
		}) as HTMLElement;

		// Derived from the dialog's own key rather than a second counter: there is
		// exactly one of these per dialog, for as long as the dialog exists.
		const labelId = `s-dialog-title-${dialogId}`;
		const dialogEl = A("div.s-dialog.neutral.s-s.extra-shadow role=dialog create=hidden destroy=hidden", opts.attrs, () => {
			// A modal owns the keyboard: claiming makes the shortcuts drawn inside
			// (the content below included) register here and silences the rest;
			// `aria-modal` takes the page behind out of the screen reader's reading
			// order, the way the backdrop takes it out of the pointer's reach; and
			// Tab is held inside, so it can't wander off into what it is covering.
			// The `?` overview passes `keyboardTransparent`: an overlay that informs
			// rather than interrupts claims none of this.
			if (!opts.keyboardTransparent) {
				const el = A() as HTMLElement;
				A.clean(claimKeyboard());
				A("aria-modal=true");
				A("keydown=", (event: KeyboardEvent) => trapTab(el, event));
			}
			// Esc closes the dialog — or, while `allowCancel` forbids it, is
			// swallowed by the no-op press, so nothing below acts on it either.
			// Anchored at whoever owned the keyboard as this dialog opened —
			// itself, or with `keyboardTransparent` the modal beneath (or the page)
			// — so it shadows whatever Esc meant so far, restored on close.
			const escAt = keyboardOwner();
			A(() => {
				const can = opts.allowCancel !== false;
				bindKey("esc", can ? "Close this dialog" : undefined, can ? close : () => {}, escAt);
			});

			A(() => {
				if (opts.header != null) {
					// The header names the dialog to assistive tech as well as visually:
					// it is what a screen reader reads out as focus enters, before the
					// control it lands on. Set from this scope (so on the dialog, and
					// withdrawn with the header), rather than pointing at an id that
					// isn't there.
					A("aria-labelledby=", labelId);
					A("header id=", labelId, opts.headerAttrs, () => drawSlot(opts.header));
				}
			});

			A("div", opts.contentAttrs, () => {
				drawSlot(opts.content, close);
			});

			A(() => {
				if (opts.footer != null) {
					A("footer", opts.footerAttrs, () => drawSlot(opts.footer));
				}
			});
		}) as HTMLElement;

		// Stacking is stated, not left to the order the elements happen to sit in
		// the DOM: a dialog sits a layer above its own backdrop, and that pair a
		// layer above the dialog it covers. (A closing dialog has left the stack
		// already; it keeps the layer it had while it fades out.)
		let depth = 0;
		A(() => {
			const index = Object.keys(dialogs).indexOf(dialogId);
			if (index >= 0) depth = index;
			backdropEl.style.zIndex = `${BASE_Z + 2*depth}`;
			dialogEl.style.zIndex = `${BASE_Z + 2*depth + 1}`;
		});

		// Once laid out, move focus into the dialog so it's keyboard-ready and focus
		// doesn't linger on whatever opened it.
		requestAnimationFrame(() => {
			// Only the top dialog claims focus: one opened *under* another (the
			// covering dialog opened straight after it) must not pull focus into
			// fields the user can't see.
			if (A.peek(() => topDialogId.value) !== dialogId) return;
			if (document.body.contains(dialogEl)) focusFirst(dialogEl);
		});
	}, (_value, dialogId) => +dialogId);
})

/**
 * Keep Tab inside a modal dialog: from its last focusable element Tab wraps
 * around to the first, and Shift+Tab from the first to the last. Without this,
 * a couple of Tabs walk out of the dialog and into the page it is covering —
 * which the backdrop makes invisible but not unreachable, so a keyboard user
 * ends up typing into something they can't see.
 */
function trapTab(dialogEl: HTMLElement, event: KeyboardEvent): void {
	if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
	const items = focusables(dialogEl);
	const edge = event.shiftKey ? items[0] : items[items.length - 1];
	if (!edge || document.activeElement !== edge) return;
	event.preventDefault();
	(event.shiftKey ? items[items.length - 1] : items[0])!.focus();
}

/**
 * A dialog rendered into `document.body` via `A.mount`, with a dimming backdrop
 * that fades in and out. Returns a `Promise<void>` that resolves when the dialog
 * closes. Lifecycle is also tied to the parent reactive scope — when that scope
 * is cleaned up the dialog disappears and the promise resolves.
 *
 * Multiple dialogs stack: each new pair (backdrop + dialog) gets a higher
 * z-index than the one it covers, while older dialogs are pushed behind their
 * covering backdrop.
 *
 * @example
 * ```ts
 * S.dialog({
 *   header: "Confirm",
 *   content: (close) => {
 *     A("p #Are you sure?");
 *     S.button({ content: "Yes", click: () => { S.alert("Nice!"); close(); } });
 *     S.button({ content: "Cancel", attrs: ".neutral", click: close });
 *   },
 * });
 * ```
 */
export function dialog(opts: DialogOptions): Promise<void> {
	const dialogId = ++dialogCount;
	if (opts.cancelWithScope !== false) A.clean(() => { delete dialogs[dialogId]; });
	return new Promise<void>((resolve) => {
		dialogs[dialogId] = {resolve, opts};
	});
}

/**
 * Shows a message dialog with a single OK button. Returns a `Promise<void>`
 * that resolves when the user dismisses it.
 *
 * @example
 * ```ts
 * await S.alert("File saved successfully.");
 * ```
 */
export function alert(message: string, opts: Partial<DialogOptions> = {}): Promise<void> {
	return dialog({
		header: "Alert",
		allowCancel: true,
		content: (close) => {
			A("p", () => { A("#", message); });
			buttonGroup({ layout: "spaced", attrs: "align-self:flex-end", content: () => {
				button({ content: "OK", click: close });
			}});
		},
		...opts,
	});
}

/**
 * Shows a confirmation dialog with Cancel and OK buttons. Returns a
 * `Promise<boolean>` — `true` if the user clicked OK, `false` otherwise.
 *
 * @example
 * ```ts
 * if (await S.confirm("Delete this item?")) S.alert("Gone!");
 * ```
 */
export function confirm(message: string, opts: Partial<DialogOptions> = {}): Promise<boolean> {
	return new Promise<boolean>((resolve) => {
		let confirmed = false;
		dialog({
			header: "Confirm",
			allowCancel: true,
			content: (close) => {
				A("p", () => { A("#", message); });
				buttonGroup({ layout: "spaced", attrs: "align-self:flex-end", content: () => {
					button({ content: "Cancel", attrs: ".neutral", click: close });
					button({ content: "OK", click: () => { confirmed = true; close(); } });
				}});
			},
			...opts,
			onClose: () => {
				resolve(confirmed);
				opts.onClose?.();
			},
		});
	});
}

/**
 * Shows a prompt dialog with a text input. Returns a `Promise<string | null>` —
 * the entered string if the user confirmed, or `null` if cancelled.
 *
 * @example
 * ```ts
 * const name = await S.prompt("Enter your name:", "Alice");
 * if (name !== null) S.alert(`Hi ${name}!`);
 * ```
 */
export function prompt(message: string, defaultValue = "", opts: Partial<DialogOptions> = {}): Promise<string | null> {
	return new Promise<string | null>((resolve) => {
		let result: string | null = null;
		dialog({
			header: "Input",
			allowCancel: true,
			content: (close) => {
				A("p", () => { A("#", message); });
				const $v = A.proxy({ value: defaultValue });
				A("form display:contents", () => {
					A("submit=", (e: Event) => {
						e.preventDefault();
						result = $v.value;
						close();
					});
					textline({ bind: A.ref($v, "value") });
					buttonGroup({ layout: "spaced", attrs: "align-self:flex-end", content: () => {
						button({ content: "Cancel", attrs: ".neutral", type: "button", click: close });
						button({ content: "OK", type: "submit" });
					}});
				});
			},
			...opts,
			onClose: () => {
				resolve(result);
				opts.onClose?.();
			},
		});
	});
}
