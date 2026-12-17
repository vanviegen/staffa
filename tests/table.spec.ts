import { test, expect, type Page } from "shotest";

// The tables demo: tables holding all their rows, and one on a ledger of ten
// thousand, which the demo (slowly) loads a hundred rows at a time.

const body = (page: Page) => page.locator(".s-panel:not(.s-panel-closing)").last().locator(":scope > .s-content");

/** The key of the ledger row at the top of the view, and how far below the header it sits. */
function topRow(page: Page) {
	return body(page).evaluate((el) => {
		const head = el.querySelector(".s-table header")!.getBoundingClientRect();
		const line = Math.max(head.bottom, el.getBoundingClientRect().top);
		const row = [...el.querySelectorAll(".s-table [data-key]")].find((r) => r.getBoundingClientRect().bottom > line + 1)!;
		return { key: row.getAttribute("data-key"), at: Math.round(row.getBoundingClientRect().top - line) };
	});
}

/** Waits for the ledger's fetch, if one was started, to land. */
const fetched = (page: Page) => page.waitForTimeout(800);

test("table: rows that are buttons, sorting, grouping, adding one, columns of its own, and stacking on a phone", async ({ page }) => {
	await page.goto("./tables");
	await page.getByText("Ada Lovelace").waitFor();

	page.describe("A row that is a button runs its handler");
	await page.locator(".s-table").first().getByRole("row", { name: /Grace Hopper/ }).click();
	await expect(page.locator(".s-toast", { hasText: "Grace Hopper was clicked." })).toBeVisible();
	// Dismissed, rather than left to go by itself at a moment the screenshots would depend on.
	await page.locator(".s-toast").getByRole("button", { name: "Dismiss" }).click();
	await expect(page.locator(".s-toast")).toHaveCount(0);

	page.describe("Typing part of a name shows only the contacts whose name has it");
	const contacts = page.locator(".s-table").first().locator("[data-key]");
	await page.getByPlaceholder("Filter by name…").fill("gr");
	await expect(contacts).toHaveText([/Grace Hopper/, /Grete Hermann/]);
	await page.getByPlaceholder("Filter by name…").fill("");
	await expect(contacts).toHaveCount(10);

	page.describe("Tapping a heading sorts on it; tapping it again reverses");
	const firstRow = page.locator(".s-table [data-key]").first();
	await page.getByRole("button", { name: "Balance" }).click();
	await expect(page.getByRole("columnheader", { name: "Balance" })).toHaveAttribute("aria-sort", "ascending");
	await expect(firstRow).toContainText("Ada Lovelace");
	await page.getByRole("button", { name: "Balance" }).click();
	await expect(page.getByRole("columnheader", { name: "Balance" })).toHaveAttribute("aria-sort", "descending");
	await expect(firstRow).toContainText("Edsger Dijkstra");

	page.describe("Sorted by country, the rows are grouped by it, in the order of their names within one");
	await page.getByRole("button", { name: "Country" }).click();
	await expect(page.getByRole("rowheader")).toHaveText(["DE", "HU", "NL", "UK", "US"]);
	await expect(page.locator(".s-table [data-key]").nth(3)).toContainText("Ada Lovelace");
	await expect(page.locator(".s-table [data-key]").nth(4)).toContainText("Alan Turing");

	page.describe("The + in the header adds a contact, which lands where the order puts it");
	await page.getByRole("button", { name: "Name", exact: true }).click();
	await expect(page.getByRole("rowheader")).toHaveCount(0);
	await page.locator(".s-table header").getByRole("button", { name: "New contact" }).click();
	await page.getByRole("dialog").getByRole("textbox").fill("Frances Allen");
	await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
	await expect(page.locator(".s-table [data-key]").nth(6)).toContainText("Frances Allen");

	page.describe("A table without columns has one for every field of its first row");
	await expect(page.locator(".s-table").nth(1).getByRole("columnheader")).toHaveText(["First name", "Last name", "Born"]);
	await page.getByRole("button", { name: "Born" }).click();
	await page.getByRole("button", { name: "Born" }).click();
	await expect(page.locator(".s-table").nth(1).locator("[data-key]").first()).toContainText("Turing");

	page.describe("On a phone, the rows stack into a list; the header keeps what can be tapped");
	await page.setViewportSize({ width: 390, height: 800 });
	await expect(page.locator(".s-table [data-key]").first().getByRole("cell", { name: "ada@example.com" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Balance" })).toBeVisible();
	await expect(page.locator(".s-table header").getByRole("button", { name: "New contact" })).toBeVisible();
});

test("table: a long list loaded as the user scrolls down, rows far from the view left undrawn, in the orders it can be loaded in", async ({ page }) => {
	await page.goto("./tables/ledger");
	await fetched(page);
	await expect(body(page).getByRole("rowheader").first()).toHaveText("November 2026");

	page.describe("A transaction added among the rows the app holds shows where it sorts: first, here");
	await body(page).locator(".s-table header").getByRole("button", { name: "New transaction" }).click();
	// In view, that is: at its start, the table doesn't keep the row that was first in place.
	await expect.poll(async () => (await topRow(page)).key).toBe("10001");
	await expect(body(page).locator("[data-key]").first()).toContainText("Gift");

	page.describe("Scrolling far down: more rows load below a view that stays put, and those far above it are no longer drawn");
	for (let i = 0; i < 12; i++) {
		await body(page).evaluate((el) => { el.scrollTop += 1200; });
		await page.waitForTimeout(50);
		const top = await topRow(page);
		await fetched(page);
		const after = await topRow(page);
		expect(after.key).toBe(top.key);
		expect(Math.abs(after.at - top.at)).toBeLessThanOrEqual(1); // Scrolling rounds to whole pixels.
	}
	const moved = await topRow(page);
	expect(Number(moved.key)).toBeLessThan(9800); // Newest first: the ids count down.
	// Read in the page: ShoTest scrolls what a locator looks at into view.
	const rows = () => body(page).evaluate((el) => ({
		held: el.querySelectorAll("[data-key]").length,
		drawn: el.querySelectorAll("[data-key]:has([role=cell])").length,
		end: el.querySelector("[role=row][aria-busy]")?.textContent,
	}));
	const scrolled = await rows();
	expect(scrolled.held).toBeGreaterThan(400);
	expect(scrolled.drawn).toBeLessThan(150);
	expect(scrolled.end).toBe("Loading…");

	page.describe("A row is a link, opening its transaction beside the ledger");
	// One well clear of the header, which Playwright would otherwise scroll into view first.
	const clicked = Number(moved.key) - 5;
	await body(page).locator(`[data-key="${clicked}"]`).click();
	await expect(page).toHaveURL(new RegExp(`/demo/tables/ledger/${clicked}$`));

	page.describe("Leave, and come back: the ledger is back at its start, with the rows the app kept");
	await page.locator(".s-nav-panel").getByRole("link", { name: "Tables" }).click();
	await page.getByText("Ada Lovelace").waitFor();
	await page.getByRole("link", { name: "ledger" }).click();
	await expect(body(page).locator("[data-key]").first()).toContainText("Gift");
	// Not counted before the next fetch lands: that is 500ms off, and taking the
	// screenshots can use those up. The kept rows plus that page are proof enough.
	await fetched(page);
	expect((await rows()).held).toBe(scrolled.held + 100);

	page.describe("Sorting by amount: the rows at hand are sorted at once, faded while the first of the list in that order load");
	await page.getByRole("button", { name: "Amount" }).click();
	expect(await page.evaluate(() => document.querySelector(".s-list[aria-busy]") != null)).toBe(true);
	await page.waitForTimeout(100); // A screenshot of it.
	await fetched(page);
	expect(await page.evaluate(() => document.querySelector(".s-list[aria-busy]") != null)).toBe(false);
	expect(await body(page).evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(1);
	await expect(body(page).locator("[data-key]").first()).toContainText("-201.99");
	await expect(body(page).getByRole("rowheader")).toHaveCount(0);
	expect((await rows()).held).toBe(100);
	await page.getByRole("button", { name: "Amount" }).click();
	await fetched(page);
	await expect(body(page).locator("[data-key]").first()).toContainText("3,150.00");

	page.describe("By date, the ledger loads from new to old only, so that is the one way its heading sorts");
	const date = page.getByRole("columnheader", { name: "Date" });
	await date.getByRole("button").click();
	await fetched(page);
	await expect(date).toHaveAttribute("aria-sort", "descending");
	await expect(body(page).locator("[data-key]").first()).toContainText("Gift");
	await date.getByRole("button").click();
	await expect(date).toHaveAttribute("aria-sort", "descending");

	page.describe("Searching payees starts the list over, with what the server finds; typing on before it answers has it find that instead");
	const search = page.getByPlaceholder("Search payees…");
	const payees = () => body(page).locator("[data-key]:has([role=cell]) > :nth-child(2)").allTextContents();
	await search.fill("r");
	await search.fill("ra");
	expect(await page.evaluate(() => document.querySelector(".s-list[aria-busy]") != null)).toBe(true);
	await fetched(page);
	await fetched(page);
	expect(new Set(await payees())).toEqual(new Set(["Railways"]));
	await search.fill("");
	await fetched(page);
	expect(new Set(await payees()).size).toBeGreaterThan(1);

	page.describe("Offline, a load fails: the end of the list says so, with a button that tries again");
	await page.getByRole("checkbox", { name: "Offline" }).check();
	await body(page).evaluate((el) => { el.scrollTop = el.scrollHeight; });
	await fetched(page);
	await expect(body(page).getByText("The rows didn't load.")).toBeVisible();
	await page.getByRole("checkbox", { name: "Offline" }).uncheck();
	await body(page).getByRole("button", { name: "Try again" }).click();
	await expect(body(page).getByText("Loading…")).toBeVisible();
	await fetched(page);
	expect((await rows()).held).toBe(200);

	page.describe("Refresh empties the rows the app holds, which starts the list over");
	await page.getByRole("button", { name: "Refresh" }).click();
	await fetched(page);
	expect((await rows()).held).toBe(100);
	expect(await body(page).evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(1);
});
