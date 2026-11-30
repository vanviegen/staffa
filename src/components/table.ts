import A from "aberdeen";
import { type Attributes, type Slot, drawSlot } from "../core.js";
import { arrowDown, arrowUp, plus } from "../icons.js";
import { iconButton } from "./button.js";
import { type ListKey, type ListOptions, type ListRows, type RowOf, SPINNER, list } from "./list.js";

/** One column of a {@link table}. */
export interface TableColumn<T> {
	/** The column's heading. */
	label?: Slot;
	/**
	 * The field of the row this column shows. Without a {@link TableColumn.cell | cell},
	 * the cell is this field's value, as text.
	 *
	 * The user sorts on it by tapping the column's heading: once from low to
	 * high, again the other way around. A list that is {@link TableOptions.loadBy | loaded}
	 * has that for the fields, and the ways around, it has a loader for.
	 */
	field?: keyof T & string;
	/**
	 * Draws the row's cell in this column. Return a string or number to have it
	 * shown as plain text, or draw anything you like into the cell and return
	 * nothing. It runs in a reactive scope of its own, so a change to what it
	 * reads redraws this one cell. Defaults to showing the {@link TableColumn.field | field}.
	 */
	cell?: (row: T) => string | number | void | null;
	/**
	 * Groups the rows while they are sorted on this column's
	 * {@link TableColumn.field | field}: a heading row naming the group comes
	 * before its first row. `true` groups rows by the field's value; a
	 * function returns the name of a row's group — the month of its date,
	 * say.
	 */
	group?: boolean | ((row: T) => string | number);
	/**
	 * Which side the cell's content keeps to. `"end"` is the one for numbers:
	 * they line up on their last digit, as every figure in a table is tabular.
	 */
	align?: "start" | "center" | "end";
	/**
	 * The column's width, as a CSS grid track: `"8rem"`, `"2fr"`, `"auto"`
	 * (as wide as the widest cell drawn). Defaults to an equal share of the
	 * width, `"minmax(0, 1fr)"`. Text that doesn't fit ends in an ellipsis.
	 */
	width?: string;
}

/** A field a {@link table}'s rows are sorted on: from low to high, or with `reverse` from high to low. */
export interface TableSort<T> {
	field: keyof T & string;
	reverse?: boolean;
}

/**
 * What a {@link table} asks a loader for: more rows of a long list in the
 * order of `field`, those that follow `cursor` — see {@link TableOptions.loadBy}.
 */
export interface TableLoad<T, R = T[]> extends TableSort<T> {
	/** The table's {@link TableOptions.rows | rows}, to add those that follow `cursor` to. */
	rows: R;
	/**
	 * Where the list goes on: what the last load resolved to, such as the
	 * server's cursor, the key of the last row it got, or an offset.
	 * `undefined` for the first rows of the list.
	 */
	cursor?: unknown;
}

/** The loaders of a {@link table}, by the field they load a list in the order of. */
export type TableLoaders<T, R = T[]> = { [F in keyof T & string]?: (load: TableLoad<T, R>) => unknown };

/** Options for {@link table}. */
export interface TableOptions<T, R = ListRows<T>> extends Pick<ListOptions<T>, "filter"> {
	/**
	 * The columns, in order. Without them, there is one for every field of the
	 * first row, headed by the field's name in plain words (`First name`, for
	 * `firstName` or `first_name`), with numbers kept to the right.
	 */
	columns?: TableColumn<T>[];
	/**
	 * The rows the table shows, as {@link ListOptions.rows | a list's}: an
	 * array of them, or an object or a `Map` of them by key, such as their id.
	 * It shows them in the order of {@link TableOptions.sort | sort}, and keeps
	 * up with a proxy as it changes: a row that is added, removed, or changed
	 * so that it sorts elsewhere shows where it belongs at once, while the
	 * user's view stays in place. It defaults to an empty array, for
	 * {@link TableOptions.loadBy | loaders} to fill: name the type of its rows
	 * then, as `S.table<Transaction>(…)`.
	 */
	rows?: R;
	/**
	 * For a list too long to load at once: the table has the first rows of it
	 * loaded, and more of them as the user scrolls down, as a
	 * {@link ListOptions.load | list's loader} does. It has one for each field
	 * the list can be loaded in the order of, from low to high: those are the
	 * fields the user can sort on. It calls the one of the field it is sorted
	 * on, and a change of order starts the list over, in that order.
	 *
	 * In an array, the rows are in the order they came in: the server's. A
	 * list whose server pushes rows in between those it has keeps them in an
	 * object or a `Map`, which the table sorts as {@link TableOptions.sort | sort}
	 * says: as the server does, which is numbers by value, anything else as
	 * text, whatever its case.
	 */
	loadBy?: TableLoaders<T, R>;
	/** As {@link TableOptions.loadBy | loadBy}, for the list in the order of a field from high to low. */
	reverseLoadBy?: TableLoaders<T, R>;
	/**
	 * A proxy holding what besides its order says which list it is, such as a
	 * search, for loaders to read. Whenever any of it changes, the table goes
	 * back to its start, and a loaded list starts over.
	 */
	query?: object;
	/**
	 * The field the rows are sorted on: numbers by value, anything else as
	 * text, whatever its case. The table rewrites this object when the user
	 * taps a heading, so pass a proxy to follow along. Whenever it changes,
	 * the table goes back to its start, and a loaded list starts over in that
	 * order. A loaded list starts out sorted on the first field of
	 * {@link TableOptions.loadBy | loadBy}, or else of
	 * {@link TableOptions.reverseLoadBy | reverseLoadBy}.
	 *
	 * Rows that tie are in the order of {@link TableOptions.secondarySorts | secondarySorts}
	 * and their keys, which is all that orders them without this: an array's
	 * rows are in its own order, until the user sorts them.
	 */
	sort?: TableSort<T>;
	/**
	 * What orders the rows that tie on {@link TableOptions.sort | sort}: these
	 * fields in turn, and then the rows' keys. The user's sorting leaves them
	 * as they are. A loader never hears of them: they order the rows of a
	 * loaded object or `Map` that the server has in the order of `sort`.
	 */
	secondarySorts?: TableSort<T>[];
	/**
	 * Makes each row a link to where this returns, opened as any link in its
	 * panel would be. `undefined` leaves that row a plain one. Don't put
	 * buttons or links in the cells of a row that is a link.
	 */
	href?: (row: T) => string | undefined;
	/** Makes each row a button that runs this; ignored for a row that has an {@link TableOptions.href | href}. */
	click?: (row: T) => void;
	/**
	 * Offers adding a row: a `+` button in the header, named by `label` (as its
	 * tooltip), which runs `click`.
	 */
	add?: { label: string; click: () => unknown };
	/** Aberdeen attr/style string applied to the table's outermost element. */
	attrs?: Attributes;
}

// Below this width the rows stack: each one is a list item, the start-aligned
// cells one under the other on the left (the first in full, the rest muted), the
// end-aligned ones on the right — what a phone's lists look like. The header
// keeps only what can be tapped: the sortable headings and the add button.
const STACKED = "@container (max-width: 30rem)";

A.insertGlobalCss({
	".s-table": {
		// `clip`, not `hidden`: a scroll container would capture the sticky header.
		"&": "container-type:inline-size overflow:clip r:$s-radius-lg font-variant-numeric:tabular-nums",
		"> [role=table]": "display:grid grid-template-columns: var(--s-cols);",
		"[role=row]": "display:grid grid-column: 1 / -1; grid-template-columns:subgrid align-items:baseline",
		"[role=row]:not(:last-child)": "border-bottom: 1px solid $s-faint;",
		"[role=row][hidden]": "display:none",
		"[role=cell], [role=columnheader]": "padding: $2 $3; min-width:0 overflow:hidden text-overflow:ellipsis white-space:nowrap",
		"[data-align=end]": "text-align:end",
		"[data-align=center]": "text-align:center",
		// The header: a raised bar, like a box's.
		header: "align-items:center border:0 r:0",
		"[role=columnheader]": "font-weight:600 font-size:0.85em fg:$s-muted",
		"[role=columnheader] > button": {
			"&": "display:inline-flex align-items:center gap:$1 max-width:100% p:0 border:0 background:none font:inherit color:inherit cursor:pointer",
			"&:hover": "fg:$s-text",
		},
		"[aria-sort]": "fg:$s-text",
		"header > .s-icon-btn": "margin: 0 $1;",
		// Rows that are links or buttons.
		"a[role=row], [role=row][tabindex]": {
			"&": "fg:inherit text-decoration:none cursor:pointer transition: background 0.12s, opacity 0.2s;",
			"&:hover": "background: color-mix(in srgb, $s-accent 9%, transparent)",
			"&:focus-visible": "outline-offset:-2px",
		},
		"[role=rowheader]": "grid-column: 1 / -1; padding: $1 $3; font-size:0.85em font-weight:600 fg:$s-muted background: color-mix(in srgb, $s-text 4%, transparent)",
		// The end of a loaded list.
		"[role=row]:not([data-key]) > [role=cell]": "padding:$3",
		// Loading the rows in a new order: the sorted heading's arrow turns into a spinner.
		"[aria-busy] [aria-sort] svg": "display:none",
		"[aria-busy] [aria-sort] > button::after": SPINNER,
	},
	[STACKED]: {
		".s-table > [role=table]": "grid-template-columns: minmax(0, 1fr);",
		".s-table header[role=row]": "display:flex",
		".s-table header[role=row]:not(:has(button))": "display:none",
		".s-table header > [role=columnheader]:not(:has(button))": "display:none",
		".s-table header > .s-icon-btn": "margin-left:auto",
		".s-table [data-key]": {
			"&": "grid-template-columns: minmax(0, 1fr) auto; grid-auto-flow: row dense; column-gap:$3 padding: $2 $3;",
			"> [role=cell]": "grid-column:1 padding:0 text-align:start",
			"> [data-align=end]": "grid-column:2 text-align:end",
			"> :not(:first-child, [data-align=end])": "fg:$s-muted font-size:0.9em",
		},
	},
});

/**
 * A table of rows under column headings, drawn in a card. Rows can be links
 * (or buttons), sorted by tapping a heading, grouped under heading rows, and
 * added to through a `+` in the header. Below 30rem wide, the rows stack into
 * a list. Every figure is tabular, so right-aligned numbers line up.
 *
 * It is a {@link list} of rows, which it sorts, filters and keeps up with,
 * and which can be loaded bit by bit as the user scrolls down. What the user
 * sees stays in place as rows come and go around it, rows far from it aren't
 * drawn, and the header stays in view while the page scrolls.
 *
 * @example
 * ```ts
 * // All the rows, a column for each of their fields, which the user can sort on.
 * S.table({ rows: $contacts });
 *
 * // Columns of your own, and rows that are links.
 * S.table({
 *   rows: $contacts,
 *   columns: [
 *     { label: "Name", field: "name" },
 *     { label: "Country", field: "country", group: true },
 *     { label: "Balance", field: "balance", align: "end", width: "8rem", cell: (c) => c.balance.toFixed(2) },
 *   ],
 *   sort: { field: "country" },
 *   secondarySorts: [{ field: "name" }],
 *   href: (c) => `/contacts/${c.id}`,
 *   add: { label: "New contact", click: newContact },
 * });
 *
 * // Only the contacts whose name has what is typed in a search box.
 * const $search = A.proxy({ text: "" });
 * S.textline({ placeholder: "Search…", bind: A.ref($search, "text") });
 * S.table({ rows: $contacts, filter: (c) => S.matchWords(c.name, $search.text) });
 *
 * // A long list, of which the table has the first rows loaded, and more as
 * // the user scrolls down, in the server's order. It can be loaded, and so
 * // sorted, by date, newest first, and by amount either way, and the server
 * // searches it by payee.
 * const $query = A.proxy({ payee: "" });
 * const load = async ({ rows, field, reverse, cursor }: S.TableLoad<Transaction>) => {
 *   const { items, next } = await api.transactions({ payee: $query.payee, field, reverse, after: cursor });
 *   rows.push(...items);
 *   return next; // `null` after the last
 * };
 * S.table<Transaction>({
 *   loadBy: { amount: load },
 *   reverseLoadBy: { date: load, amount: load },
 *   query: $query,
 *   sort: { field: "date", reverse: true },
 * });
 * ```
 */
export function table<T = never, R extends ListRows<any> = T[]>(o: TableOptions<RowOf<R>, R>): void;
export function table<T>(o: TableOptions<T>): void {
	const columns = o.columns ?? A.proxy([] as TableColumn<T>[]);
	const rows = A.proxy(o.rows ?? [] as T[]);

	const loaded = !!(o.loadBy || o.reverseLoadBy);
	const loaders = (reverse?: boolean): TableLoaders<T, ListRows<T>> => (reverse ? o.reverseLoadBy : o.loadBy) ?? {};
	/** Whether the rows can be sorted on a field, that way around: a loaded list, where it has a loader for it. */
	const sorts = (field: string, reverse?: boolean) => !loaded || field in loaders(reverse);
	const ascending = Object.keys(loaders())[0];
	const $sort = A.proxy(o.sort ?? { field: ascending ?? Object.keys(loaders(true))[0], reverse: !ascending && loaded }) as Partial<TableSort<T>>;

	/** The name of a row's group, where the field the rows are sorted on groups them. */
	const groupOf = (row: T) => {
		const field = $sort.field;
		const group = field && columns.find((c) => c.field === field)?.group;
		return typeof group === "function" ? group(row) : group ? row[field!] : undefined;
	};

	A("div.s-table.s-s.neutral.shadow", o.attrs, () => {
		if (!o.columns) {
			A(() => {
				// Any row will do.
				const all = rows as Map<ListKey, Record<string, unknown>> | Record<ListKey, Record<string, unknown>>;
				let row: Record<string, unknown> | undefined;
				if (all instanceof Map) row = all.values().next().value;
				else for (const k in all) { row = all[k]; break; }
				if (!row) return;
				const any = row;
				A.copy(columns, (Object.keys(any) as (keyof T & string)[]).map((field) => ({ field, label: titled(field), align: typeof any[field] === "number" ? "end" as const : undefined })));
			});
		}
		A(() => A("--s-cols:", columns.map((c) => c.width ?? "minmax(0, 1fr)").join(" ") + (o.add ? " auto" : "")));

		list({
			rows,
			attrs: "role=table",
			filter: o.filter,
			// Rows that tie on every sort are in the order of their keys: numbers
			// as such, also where they name the properties of an object. A loaded
			// array is in the order its rows came in: the server's.
			order: loaded && Array.isArray(A.unproxy(rows)) ? undefined : (row, k) => [
				...[...($sort.field ? [$sort as TableSort<T>] : []), ...(o.secondarySorts ?? [])].map(({ field, reverse }) => sortPart(row[field], reverse)),
				sortPart(String(+k) === k ? +k : k),
			],
			load: loaded ? (rows, cursor) => loaders($sort.reverse)[$sort.field!]!({ rows, field: $sort.field!, reverse: !!$sort.reverse, cursor }) : undefined,
			// A change of order, as of the app's query, takes the table back to its start.
			query: A.proxy({ sort: $sort, query: o.query }),
			header: () => {
				A(".s-s.neutral role=row");
				for (const c of columns) {
					A("div role=columnheader data-align=", c.align, () => {
						const field = c.field;
						if (field == null || !(sorts(field) || sorts(field, true))) return drawSlot(c.label);
						const sorted = () => $sort.field === field;
						A(() => A("aria-sort=", sorted() ? ($sort.reverse ? "descending" : "ascending") : undefined));
						// A first tap sorts on the column from low to high, a second one the other way around: where the rows can be.
						const tap = () => {
							const reverse = sorted() && !$sort.reverse;
							Object.assign($sort, { field, reverse: sorts(field, reverse) ? reverse : !reverse });
						};
						A("button type=button click=", tap, () => {
							drawSlot(c.label);
							A(() => { if (sorted()) ($sort.reverse ? arrowDown : arrowUp)({ size: "1.1em" }); });
						});
					});
				}
				if (o.add) iconButton({ icon: plus, tooltip: o.add.label, click: o.add.click, attrs: ".small" });
			},
			heading: (row) => {
				const group = groupOf(row);
				if (group != null) A("div role=row", () => A("div role=rowheader", "text=", group));
			},
			row: (row) => {
				const href = o.href?.(row);
				return A(href != null ? "a" : "div", "role=row", () => {
					if (href != null) A("href=", href);
					else if (o.click) {
						A("tabindex=0 click=", () => o.click!(row), "keydown=", (e: KeyboardEvent) => {
							if (e.key === "Enter") o.click!(row);
						});
					}
					for (const c of columns) {
						A("div role=cell data-align=", c.align, () => {
							const text = c.cell ? c.cell(row) : c.field != null ? row[c.field] as string | number : undefined;
							if (text != null) A("text=", text);
						});
					}
				});
			},
		});
	});
}

/** A value as part of an `A.onEach` sort key: numbers by value, anything else as text, whatever its case. */
function sortPart(value: unknown, reverse?: boolean) {
	if (typeof value === "number") return reverse ? -value : value;
	const text = value == null ? "" : String(value).toLowerCase();
	// The end mark has "ann" follow "anna" in reverse, which inverting alone doesn't.
	return reverse ? `${A.invertString(text)}￿` : text;
}

/** A heading for a field: `firstName` and `first_name` are both "First name". */
const titled = (field: string) => field
	.replace(/([a-z\d])([A-Z])([a-z]?)/g, (_, a: string, b: string, c: string) => `${a} ${c ? b.toLowerCase() : b}${c}`)
	.replace(/[-_]+/g, " ")
	.replace(/^./, (c) => c.toUpperCase());
