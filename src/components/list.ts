import A from "aberdeen";
import type { Attributes } from "../core.js";
import { button } from "./button.js";

/**
 * What identifies a row of a {@link list}: its key in {@link ListOptions.rows | rows}.
 * That is its index in an array, its property name in an object, and its key
 * in a `Map`.
 */
export type ListKey = string | number;

/** The rows of a {@link list}: an array of them, or an object or a `Map` of them by key, such as their id. */
export type ListRows<T> = T[] | Record<ListKey, T> | Map<ListKey, T>;

/** Options for {@link list}. */
export interface ListOptions<T, R = ListRows<T>> {
	/**
	 * The rows the list shows: an array of them, or an object or a `Map` of
	 * them by key, such as their id. The list keeps up with a proxy as it
	 * changes, while the user's view stays in place: rows that come and go
	 * above it don't move it. An array's rows are keyed by their place in it,
	 * so for rows that come and go other than at its end, key them by id
	 * instead, and have {@link ListOptions.order | order} put them in place.
	 *
	 * That is the whole list, as a rule. Of one too long to load at once, it
	 * is the rows at hand, if any: the {@link ListOptions.load | loader} adds
	 * the rest. It defaults to an empty array, for the loader to fill: name
	 * the type of its rows then, as `S.list<Message>(…)`.
	 */
	rows?: R;
	/**
	 * Draws a row as one element, and returns that, as `A()` does. It runs in
	 * a reactive scope of its own. Rows far from the user's view aren't drawn,
	 * but keep their room, so there may come to be many.
	 */
	row: (row: T, key: ListKey) => Element | undefined;
	/**
	 * Where a row goes: a sort key, as `A.onEach` takes, which moves the row
	 * when what it reads changes. `undefined` leaves the row out. Without
	 * this, rows are in the order of their keys: an array's in its own order,
	 * an object's or a `Map`'s by key, numbers as such.
	 */
	order?: (row: T, key: ListKey) => string | number | (string | number)[] | undefined;
	/**
	 * Shows only the rows this returns `true` for. It runs in a reactive scope
	 * of its own for each row, so a change to what it reads, such as a search
	 * in a proxy, shows and hides the rows it concerns. Of a loaded list, it
	 * shows the rows at hand that pass, and more load as fewer show; to have
	 * the server search, use a {@link ListOptions.query | query} instead.
	 */
	filter?: (row: T) => boolean;
	/**
	 * Draws the heading of the group a row is in, if it has one: its day, say.
	 * A heading shows above the first row of its group only, as the rows are
	 * ordered: those with the same text as the one before are hidden.
	 */
	heading?: (row: T) => void;
	/** Draws what goes above the rows, in a header that stays in view as they scroll. */
	header?: () => void;
	/**
	 * For a list too long to load at once: the list has the first rows of it
	 * loaded, and more of them as the user scrolls down.
	 *
	 * The list calls this whenever it wants more rows: when it opens, and when
	 * the user scrolls near the last row loaded. It adds the rows that follow
	 * `cursor` to the {@link ListOptions.rows | rows} it is given, as many as
	 * suits the server, and returns a promise of where the list goes on from
	 * there: the server's cursor, the key of the last row, an offset, or just
	 * `true`.
	 * That is the `cursor` it is given next, which is `undefined` for the
	 * first rows. `undefined` or `null` says the list ends there; until then,
	 * its end shows as loading. A subscription that keeps the first rows of
	 * the list up to date can go by how many it holds, as its cursor, holding
	 * more each time. Should the promise reject, the end of the list says so,
	 * with a button to try again.
	 *
	 * In an array, the rows are in the order they came in: the server's. A
	 * list whose server pushes rows in between those it has keeps them in an
	 * object or a `Map`, and has {@link ListOptions.order | order} sort them
	 * as the server does. Whatever else changes `rows` shows as well. An app
	 * that keeps them, to give them as `rows` later, has the list back at
	 * once, and it goes on from where they left off.
	 *
	 * A change of {@link ListOptions.query | query} starts the list over: it
	 * empties `rows` and loads them from the start, showing those of the last,
	 * faded, until the first of the new one are there. So does an app that
	 * empties `rows`, to have the list loaded afresh. A load that is under
	 * way then is waited for, and what it added thrown out.
	 *
	 * This runs in a reactive scope, so `A.clean()` in it, before its first
	 * `await`, ends a subscription once the list asks again, or is gone.
	 * Nothing it reads subscribes: what the list depends on goes in the
	 * query. The list waits for one call's promise before it makes the next.
	 */
	load?: (rows: R, cursor: any) => unknown;
	/**
	 * A proxy holding what says which list this is, besides its rows, such as
	 * a search, or the order a loaded list is in. Whenever any of it changes,
	 * the list goes back to its start, and a loaded one starts over.
	 */
	query?: object;
	/** Aberdeen attr/style string applied to the list's element. `role=table` (or `grid`) makes its end a row of one cell. */
	attrs?: Attributes;
}

/**
 * Where each loaded list goes on, by its rows: what the last load into them
 * resolved to, since they were last emptied. `undefined` or `null` is the end.
 */
const cursors = new WeakMap<object, unknown>();

/** A list asks for more rows once fewer than this are left from the top of the view down. */
const NEAR = 80;

/** A spinning ring, as the content of a `::before` or `::after`. */
export const SPINNER = "content:'' display:inline-block flex-shrink:0 width:1em height:1em r:50% vertical-align:-0.15em " +
	"border: 2px solid currentColor; border-top-color:transparent; animation: s-spin 0.7s linear infinite;";

A.insertGlobalCss({
	".s-list": {
		// The list keeps the view in place itself.
		"&": "overflow-anchor:none",
		"> *": "transition: opacity 0.2s;",
		// The header stays in view.
		"> header": "position:sticky top:0 z-index:1",
		// A heading like the one before it.
		"> [hidden]": "display:none",
		// In a grid (a table's), these span its width.
		"> .s-list-away, > .s-list-end, > .s-list-end > *": "grid-column: 1 / -1;",
		"> .s-list-end > *": "padding:$3 text-align:center fg:$s-muted",
		"> .s-list-end[aria-busy] > *::before": SPINNER + " margin-right:$2",
		"> .s-list-end .s-btn": "margin-left:$2",
		// Starting over: the rows of the last list fade until the first of the new one are there.
		"&[aria-busy] > :not(header)": "opacity:0.4",
	},
	// Over the rows below it, unless it has a background of its own.
	":where(.s-list > header)": "background-color:$s-bg",
});

/**
 * A list of rows, drawn as the app likes, that keeps up with a reactive
 * collection of them, in the order and with the filter it is given. What the
 * user sees stays in place as rows come and go around it, rows far from it
 * aren't drawn, and its header stays in view while the page scrolls.
 *
 * For a list too long to load at once, it asks for more rows to be
 * {@link ListOptions.load | loaded} into that collection as the user scrolls
 * down. `S.table` is a list of this kind.
 *
 * @example
 * ```ts
 * // Search results, loaded twenty at a time as the user scrolls down: the
 * // server's order is theirs, and a new search starts the list over.
 * const $search = A.proxy({ text: "" });
 * S.list<Result>({
 *   row: (r) => A("a.result href=", r.url, () => A("strong#", r.title)),
 *   load: async (rows, page = 0) => {
 *     const found = await api.search($search.text, page);
 *     rows.push(...found);
 *     if (found.length === 20) return page + 1;
 *   },
 *   query: $search,
 * });
 *
 * // Messages that come in live, newest first, under a heading for each day.
 * S.list({
 *   rows: $messages, // A `Map` of them by id.
 *   order: (m) => -m.time,
 *   heading: (m) => A("h3#", day(m.time)),
 *   row: (m) => A("div.message", () => A("p#", m.text)),
 * });
 * ```
 */
export function list<T = never, R extends ListRows<any> = T[]>(o: ListOptions<RowOf<R>, R>): void;
export function list<T>(o: ListOptions<T>): void {
	/** The room of each row that is away: too far from the view to be drawn. It is `0` while the row is drawn. */
	const away = new WeakMap<Element, { room: number }>();
	/** The rows, as a proxy and as they are. */
	const held = A.proxy(o.rows ?? [] as T[]), raw = A.unproxy(held);
	// Emptied while no list showed them, they hold the list from its start.
	if (A.peek(() => A.isEmpty(held))) cursors.delete(raw);
	/**
	 * The rows shown, and what is known of a loaded list: whether it has
	 * `more` of them (it does, until a load says otherwise), what the loader
	 * was last asked for, whether that is still `loading`, and whether it
	 * `failed`. It is `busy` starting over, while the rows shown are a copy of
	 * those of the last list, until the first of the new one are there.
	 */
	const $list = A.proxy({
		rows: raw,
		more: !!o.load && (!cursors.has(raw) || cursors.get(raw) != null),
		loading: false, busy: false, failed: false, asked: undefined as { cursor: unknown } | undefined,
	});
	/** Whether the list is to start over once the load under way lands, which is of the list as it was. */
	let stale = false;
	// In a table or a grid, the end of the list is a row of one cell.
	const tabular = /\brole=(table|grid|treegrid)\b/.test(o.attrs ?? "");

	const grid = A("div.s-list", o.attrs, () => {
		A("aria-busy=", A.derive(() => $list.busy ? "true" : undefined));
		if (o.header) A("header", o.header);
		A(() => A.onEach($list.rows as Record<ListKey, T>, (row, key) => {
			if (o.heading) A(() => o.heading!(row));
			const $row = A.proxy({ room: 0 });
			A(() => {
				// Away, a row is an empty stand-in that keeps its room.
				const el = $row.room ? A("div.s-list-away height:", `${$row.room}px`) : o.row(row, key);
				if (!el) return;
				el.setAttribute("data-key", String(key));
				away.set(el, $row);
			});
		}, (row, key) => o.filter && !o.filter(row) ? undefined : o.order ? o.order(row, key) : String(+key) === key ? +key : key));
		A(() => {
			if (!$list.failed && !$list.more) return;
			A("div.s-list-end", tabular && "role=row", $list.failed ? undefined : "aria-busy=true", () => A("div", tabular && "role=cell", () => {
				if (!$list.failed) return A("#Loading…");
				A("#The rows didn't load.");
				button({ content: "Try again", attrs: ".neutral .small", click: () => { $list.failed = false; ask(); } });
			}));
		});
	}) as HTMLElement;

	/** Asks the loader for the rows that follow where the last load left off. */
	const ask = () => A.peek(() => Object.assign($list, { loading: true, asked: { cursor: cursors.get(raw) } }));

	const view = keepInView(grid, away, (pos, count) => A.peek(() => {
		if ($list.more && !$list.loading && !$list.failed && count - pos < NEAR) ask();
	}));

	/**
	 * Loads the list afresh, going back to its start: shows a copy of the
	 * rows, faded, and empties them, which has the first of the list
	 * loaded. A load under way is of the list as it was: once it lands, the
	 * list starts over.
	 */
	const startOver = () => A.peek(() => {
		view.toStart();
		if (!$list.busy) Object.assign($list, { rows: copyOf(raw), busy: true });
		Object.assign($list, { more: true, failed: false });
		stale = $list.loading;
		if (stale) return;
		if (!A.isEmpty(held)) empty(held); // Which has this run again, below.
		else { cursors.delete(raw); ask(); }
	});

	if (o.load) {
		if (A.peek($list, "more")) ask();
		A(() => {
			const asked = A.unproxy($list.asked);
			if (!asked) return;
			/** After a load: starts the list over, where that waited for it, or else `takes` what came of it. */
			const land = (takes: () => void) => {
				$list.loading = false;
				if (stale) startOver();
				else takes();
			};
			void new Promise((resolve) => resolve(A.peek(() => o.load!(held, asked.cursor)))).then(
				(cursor) => land(() => {
					cursors.set(raw, cursor);
					Object.assign($list, { rows: raw, busy: false, more: cursor != null });
					A.runQueue(); // Draws what came, for `restore` to measure the view.
					view.restore();
				}),
				(error: unknown) => {
					console.error(error);
					land(() => { $list.failed = true; });
				},
			);
		});

		// Rows that are emptied, by the app or by `startOver`, start the list
		// over. Those that are empty to begin with are just that.
		let opened = false;
		A(() => {
			if (A.isEmpty(held) && opened) startOver();
			opened = true;
		});
	}

	if (o.query) onChange(o.query, o.load ? startOver : view.toStart);
}

/** The row of some {@link ListRows}. */
export type RowOf<R> = R extends (infer T)[] ? T : R extends Map<ListKey, infer T> ? T : R extends Record<ListKey, infer T> ? T : never;

/** Calls `then` whenever anything in `of` changes. */
function onChange(of: object, then: () => void) {
	let first = true;
	A(() => {
		A.clone(of); // Subscribes to all of it.
		if (!first) A.peek(then);
		first = false;
	});
}

/** A copy of some rows, of the same kind. */
const copyOf = <T>(rows: ListRows<T>): ListRows<T> => rows instanceof Map ? new Map(rows) : Array.isArray(rows) ? [...rows] : { ...rows };

/** Empties some rows. */
function empty<T>(rows: ListRows<T>) {
	if (rows instanceof Map) rows.clear();
	else if (Array.isArray(rows)) rows.length = 0;
	else for (const k in rows) delete rows[k];
}

/**
 * Looks after the rows of a list as its nearest scrolling ancestor shows
 * them. It keeps the row at the top of the view where it is while rows come
 * and go around it, has rows far from the view go `away`, and shows a group's
 * heading above its first row only. `near` hears the position of the row at
 * the top among the `count` there are, whenever it may have changed. Returns
 * `restore`, to call when it may have without the rows changing, and
 * `toStart`, which takes the list back to its start.
 */
function keepInView(grid: HTMLElement, away: WeakMap<Element, { room: number }>, near: (pos: number, count: number) => void) {
	/** The row at the top, and how far below the header its top edge is. */
	let anchor: { key: string; at: number } | undefined;

	const scroller = (): HTMLElement => {
		for (let el = grid.parentElement; el; el = el.parentElement) {
			if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
		}
		return document.scrollingElement as HTMLElement;
	};
	const header = grid.querySelector(":scope > header") as HTMLElement | null;
	/** The viewport y of the scroller's top edge. */
	const edge = (s: HTMLElement) => s === document.scrollingElement ? 0 : s.getBoundingClientRect().top + s.clientTop;
	/** The viewport y below which rows are in view: under the header, stuck to the scroller's top. */
	const line = (s: HTMLElement) => edge(s) + (header?.offsetHeight ?? 0);

	/** Finds the row at the top. */
	const measure = () => {
		const y = line(scroller());
		const rows = [...grid.querySelectorAll(":scope > [data-key]")];
		// More than a sliver left by rounding, that is.
		const pos = rows.findIndex((row) => row.getBoundingClientRect().bottom > y + 1);
		if (pos < 0) return near(rows.length, rows.length);
		const at = rows[pos].getBoundingClientRect().top - y;
		// At the start of the list there is no row to keep in place: one that comes in above the first shows.
		anchor = pos === 0 && at > -1 ? undefined : { key: rows[pos].getAttribute("data-key")!, at };
		near(pos, rows.length);
	};

	/** After the rows changed: keeps the anchor in place. */
	const restore = () => {
		if (!grid.isConnected) return;
		// A group's heading shows above its first row only.
		let group: string | null = null;
		for (const heading of grid.querySelectorAll<HTMLElement>(":scope > :not(header, [data-key], .s-list-end)")) {
			heading.hidden = heading.textContent === group;
			group = heading.textContent;
		}
		const s = scroller();
		// Stuck at the edge, not inside the scroller's padding, where rows would show above it.
		if (header) header.style.top = `-${getComputedStyle(s).paddingTop}`;
		const row = anchor && grid.querySelector(`:scope > [data-key="${CSS.escape(anchor.key)}"]`);
		if (row) s.scrollTop += row.getBoundingClientRect().top - line(s) - anchor!.at;
		measure();
	};

	const onScroll = (e: Event) => {
		const s = scroller();
		if (e.target === s || (e.target === document && s === document.scrollingElement)) measure();
	};

	// Rows more than a screen and a half from the view are away, keeping the
	// room they had — unless they have none, in a list that isn't shown.
	let far: IntersectionObserver;
	// Deferred, to come after whatever else the drawing of the page does to its
	// scroll position, such as a panel's `persistScroll`.
	queueMicrotask(() => {
		const s = scroller();
		far = new IntersectionObserver((entries) => {
			for (const { target, isIntersecting, boundingClientRect: { height } } of entries) {
				if (isIntersecting || height) away.get(target)!.room = isIntersecting ? 0 : height;
			}
		}, { root: s === document.scrollingElement ? null : s, rootMargin: "150% 0px" });
		for (const row of grid.querySelectorAll(":scope > [data-key]")) far.observe(row);
		restore();
	});
	const mutations = new MutationObserver((records) => {
		for (const { addedNodes, removedNodes } of records) {
			for (const node of removedNodes) if (away.has(node as Element)) far?.unobserve(node as Element);
			for (const node of addedNodes) if (away.has(node as Element)) far?.observe(node as Element);
		}
		restore();
	});
	mutations.observe(grid, { childList: true, subtree: true, characterData: true });
	const resizes = new ResizeObserver(restore);
	resizes.observe(grid);
	document.addEventListener("scroll", onScroll, { capture: true, passive: true });
	A.clean(() => {
		mutations.disconnect();
		resizes.disconnect();
		far?.disconnect();
		document.removeEventListener("scroll", onScroll, { capture: true });
	});

	return {
		restore,
		toStart: () => {
			anchor = undefined;
			const s = scroller();
			// Only ever up: a list further down the page is at its start already.
			s.scrollTop += Math.min(0, grid.getBoundingClientRect().top - edge(s) - parseFloat(getComputedStyle(s).paddingTop));
		},
	};
}
