import { test, expect, type Page } from "shotest";

// The inbox demo: an S.list on an array, which the demo (slowly) loads thirty
// messages at a time, in the order its server sends them, newest first.

const body = (page: Page) => page.locator(".s-panel:not(.s-panel-closing)").last().locator(":scope > .s-content");

/** The key of the row at the top of the view, and how far below the view's top edge it sits. */
function topRow(page: Page) {
	return body(page).evaluate((el) => {
		const line = el.getBoundingClientRect().top;
		const row = [...el.querySelectorAll(".s-list > [data-key]")].find((r) => r.getBoundingClientRect().bottom > line + 1)!;
		return { key: row.getAttribute("data-key"), at: Math.round(row.getBoundingClientRect().top - line) };
	});
}

/** Waits for the inbox's fetch, if one was started, to land. */
const fetched = (page: Page) => page.waitForTimeout(800);

test("list: an array loaded as the user scrolls down, in the server's order, under a heading for each day", async ({ page }) => {
	await page.goto("./tables/inbox");
	const rows = body(page).locator(".s-list > [data-key]");

	page.describe("The newest messages load, as many as fill the view and some, with a heading above each day's first");
	await expect(rows).toHaveCount(90);
	await expect(rows.nth(0)).toContainText("#1000");
	await expect(rows.nth(1)).toContainText("#999");
	const headings = body(page).locator(".s-list > h3:not([hidden])");
	await expect(headings.first()).toHaveText("Friday, November 27");
	await expect(headings).toHaveCount(23); // Four messages a day.

	page.describe("Scrolling down: more load below a view that stays put, and those far above it are left undrawn");
	for (let i = 0; i < 6; i++) {
		await body(page).evaluate((el) => { el.scrollTop += 1500; });
		await page.waitForTimeout(50);
		const top = await topRow(page);
		await fetched(page);
		const after = await topRow(page);
		expect(after.key).toBe(top.key);
		expect(Math.abs(after.at - top.at)).toBeLessThanOrEqual(1); // Scrolling rounds to whole pixels.
	}
	expect(await rows.count()).toBeGreaterThan(200);
	expect(await body(page).locator(".s-list > .s-list-away").count()).toBeGreaterThan(50);
	await expect(body(page).locator(".s-list-end")).toHaveText("Loading…");
});
