import A from "aberdeen";
import { type Slot, type Attributes, drawSlot, followAnchor, mountPortal } from "../core.js";

/** Options for {@link addTooltip}. */
export interface TooltipOptions {
	/** The tooltip text or draw function. A string is rendered as rich text. */
	tip: Slot;
	/**
	 * Which side the tooltip appears on. Defaults to `"top"`.
	 * Automatically flips to the opposite side when there isn't enough room.
	 */
	placement?: "top" | "bottom" | "left" | "right";
	/** Aberdeen attr/style string applied to the tip panel. */
	attrs?: Attributes;
}

// Background, ink, border, radius and elevation come from the `.s-s.neutral.shadow`
// surface; portalled to <body>, it renders at the page's next neutral shade.
A.insertGlobalCss({
	".s-tt-tip": {
		"&":
			"position:fixed z-index:500 " +
			"max-width:20rem w:max-content " +
			"padding: 0.3em 0.65em; font-size:0.85em line-height:1.4 " +
			"pointer-events:none",
	},
});

// ─── Global portal state ────────────────────────────────────────────────────

// At most one tooltip at a time; the anchor is the element whose rect positions it.
const $ttActive = A.proxy<{ opts: TooltipOptions; anchor: HTMLElement } | undefined>(undefined);

function computePos(rect: DOMRect, tipW: number, tipH: number, placement: string): { x: number; y: number } {
	const gap = 7;
	const vw = window.innerWidth;
	const vh = window.innerHeight;
	let x = 0, y = 0;

	if (placement === "bottom") {
		x = rect.left + (rect.width - tipW) / 2;
		y = rect.bottom + gap;
		if (y + tipH > vh - 8) { y = rect.top - tipH - gap; }
	} else if (placement === "left") {
		x = rect.left - tipW - gap;
		y = rect.top + (rect.height - tipH) / 2;
		if (x < 8) { x = rect.right + gap; }
	} else if (placement === "right") {
		x = rect.right + gap;
		y = rect.top + (rect.height - tipH) / 2;
		if (x + tipW > vw - 8) { x = rect.left - tipW - gap; }
	} else {
		// top (default)
		x = rect.left + (rect.width - tipW) / 2;
		y = rect.top - tipH - gap;
		if (y < 8) { y = rect.bottom + gap; }
	}

	return {
		x: Math.max(8, Math.min(x, vw - tipW - 8)),
		y: Math.max(8, Math.min(y, vh - tipH - 8)),
	};
}

// ─── Portal ──────────────────────────────────────────────────────────────────

mountPortal(() => {
	const active = $ttActive.value;
	if (!active) return;
	const { opts, anchor } = active;
	const placement = opts.placement ?? "top";

	const tipEl = A("div.s-tt-tip.s-s.neutral.shadow role=tooltip", opts.attrs, () => drawSlot(opts.tip)) as HTMLElement;

	followAnchor(anchor, (rect) => {
		// Out of the viewport, or on a panel that slid off and went inert: nothing
		// left to explain, and no `mouseleave` is coming to say so.
		if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth || anchor.closest("[inert]")) {
			$ttActive.value = undefined;
			return;
		}
		const { x, y } = computePos(rect, tipEl.offsetWidth, tipEl.offsetHeight, placement);
		tipEl.style.left = x + "px";
		tipEl.style.top = y + "px";
	});
});

// ─── Public component ────────────────────────────────────────────────────────

/**
 * Attaches a tooltip to the current element, shown on hover or keyboard focus.
 * The tip panel is portalled into `document.body`, so `overflow:hidden` ancestors
 * never clip it; it is placed from the element's bounding rect, flipping to the
 * opposite side when near the viewport edge.
 *
 * @example
 * ```ts
 * S.button(() => {
 *   A("#Save");
 *   S.addTooltip({ tip: "Saves your work to the cloud" });
 * });
 * 
 * A(" ");
 *
 * S.button(() => {
 *   A(".danger #Delete");
 *   S.addTooltip({ tip: "Dangerous — cannot be undone", placement: "bottom" });
 * });
 * ```
 */
export function addTooltip(opts: TooltipOptions): void {
	// Pressing the anchor dismisses its tip until the pointer leaves, as a native
	// `title` does: whatever the press opens shouldn't sit under the tip.
	let pressed = false;
	const show = (e: Event) => {
		if (!pressed) $ttActive.value = { opts, anchor: e.currentTarget as HTMLElement };
	};
	// Only this anchor's own tip: another one may have taken over since.
	const hide = (e: Event) => {
		if (A.unproxy($ttActive).value?.anchor === e.currentTarget) $ttActive.value = undefined;
	};

	A("mouseenter=", show);
	A("mouseleave=", (e: Event) => {
		pressed = false;
		hide(e);
	});
	A("pointerdown=", (e: Event) => {
		pressed = true;
		hide(e);
	});
	// Keyboard focus only: programmatic focus (a nav opening on its current row,
	// say) would pop a tip over the very thing it describes.
	A("focusin=", (e: Event) => {
		if ((e.target as Element).matches?.(":focus-visible")) show(e);
	});
	A("focusout=", hide);

	A.clean(() => {
		// Compare raw: the proxy's getter wraps stored objects, so `$ttActive.value.opts`
		// would be a Proxy that never equals our raw `opts`.
		if (A.unproxy($ttActive).value?.opts === opts) $ttActive.value = undefined;
	});
}
