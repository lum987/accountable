import { expect, test } from "./fixtures";
import { resetToSampleData } from "./helpers";

test.beforeAll(resetToSampleData);

const TO_DARK = "Switch to dark mode";
const TO_LIGHT = "Switch to light mode";
const SECTIONS = ["/", "/organizations", "/contacts", "/deals", "/pipeline"];

function toggle(page: import("@playwright/test").Page) {
  return page.getByRole("button", { name: /Switch to (dark|light) mode/ });
}

test("the first visit is light, and the toggle offers dark", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAccessibleName(TO_DARK);
});

test("clicking the toggle switches to dark on the same address", async ({ page }) => {
  await page.goto("/organizations");
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAccessibleName(TO_LIGHT);
  await expect(page).toHaveURL(/\/organizations$/);
});

test("the chosen mode survives a reload", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle(page)).toHaveAccessibleName(TO_LIGHT);
  await toggle(page).click();
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
});

test("the toggle is on every section and changes the mode there", async ({ page }) => {
  await page.goto("/");
  for (const path of SECTIONS) {
    await page.goto(path);
    await expect(toggle(page)).toBeVisible();
    await toggle(page).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await toggle(page).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  }
});

test("the page and its dialogs take the dark colors", async ({ page }) => {
  await page.goto("/deals");
  await toggle(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Deals" })).toBeVisible();
  const pageColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(pageColor).toBe("rgb(4, 35, 46)");

  await page.getByRole("button", { name: "Add deal" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("background-color", "rgb(2, 24, 32)");
});

test("the toggle works from the keyboard", async ({ page }) => {
  await page.goto("/");
  await toggle(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await toggle(page).focus();
  await page.keyboard.press(" ");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
});

test("it still works when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
