import { test, expect, type Page, type Locator } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { database } from "../db/client";
import { users, posts } from "../db/schema";
import { validateAccount } from "../lib/validate";
const email = "test-" + randomUUID() + "@example.com";
const pass = randomUUID();
const tag = "Testing " + randomUUID();
const button = (target: Locator | Page, name: string) =>
  target.getByRole("button", { name, exact: true });
async function login(page: Page, mail: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(mail);
  await page.locator("#password").fill(password);
  await button(page, "Sign in").click();
  await expect(page.locator("article").first()).toBeVisible();
}
async function edit(page: Page, row: Locator, value: string) {
  await button(row, "Post options").click();
  await page.getByRole("menuitem", { name: "Edit post" }).click();
  await page.getByLabel("Edit text").fill(value);
  await button(page, "Save changes").click();
  await expect(row).toContainText(value);
  await expect(row).toContainText("Edited");
}
async function remove(page: Page, row: Locator) {
  await button(row, "Post options").click();
  await page.getByRole("menuitem", { name: "Delete post" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button(page, "Delete").click();
  await expect(row).toHaveCount(0);
}
test("account validation boundaries", () => {
  expect(
    validateAccount("signup", "Li", "li@example.com", "12345678"),
  ).toBeNull();
  for (const [name, mail, password] of [
    [" ", "a@b.com", pass],
    ["Good", "bad", pass],
    ["Good", "a@b.com", "1234567"],
    ["Good", "a@b.com", "a".repeat(129)],
  ]) {
    expect(validateAccount("signup", name, mail, password)).toBeTruthy();
  }
});
test("rejects anonymous and cross-site writes", async ({
  request,
  baseURL,
}) => {
  for (const action of ["create", "edit", "delete", "like", "comment"]) {
    expect(
      (
        await request.post("/api", {
          data: { action },
          headers: { origin: baseURL! },
        })
      ).status(),
    ).toBe(401);
  }
  expect(
    (
      await request.post("/api", {
        data: { action: "create" },
        headers: { origin: "https://other.example" },
      })
    ).status(),
  ).toBe(403);
});
test("mobile signup, personal changes, persisted session, theme and logout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await page.goto("/signup");
    await button(page, "Create account").click();
    await expect(page.locator("form").getByRole("alert")).toBeVisible();
    await page.getByLabel("Full name").fill("Casey Test");
    await page.getByLabel("Email address").fill(email);
    await page.locator("#password").fill(pass);
    await button(page, "Create account").click();
    await expect(page.locator("article").first()).toBeVisible();
    await button(page, "Toggle theme").click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await button(page, "Toggle theme").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByLabel("Post text").fill(tag);
    await button(page, "Post").click();
    const row = page.locator("article").filter({ hasText: tag });
    await expect(row).toHaveCount(1);
    await edit(page, row, tag + " edited");
    await remove(page, row);
    await button(page, "Account options").click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/login/);
    await page.goto("/");
    await expect(page).toHaveURL(/login/);
    await page.getByLabel("Email address").fill(email);
    await page.locator("#password").fill("invalid!");
    await button(page, "Sign in").click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Incorrect",
    );
  } finally {
    await database().delete(users).where(eq(users.email, email));
  }
});
test("two reviewers share posts, comments, likes and profile counts", async ({
  page,
  browser,
  baseURL,
}) => {
  const second = await browser.newPage({ baseURL });
  const errors: string[] = [];
  for (const p of [page, second]) {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
  }
  try {
    await Promise.all([
      login(page, "alex@example.com", process.env.DEMO_ONE!),
      login(second, "maya@example.com", process.env.DEMO_TWO!),
    ]);
    expect(await page.locator("article").count()).toBeGreaterThanOrEqual(60);
    await page.getByLabel("Post text").fill(tag);
    await button(page, "Post").click();
    const row = page.locator("article").filter({ hasText: tag });
    await expect(row).toHaveCount(1);
    await second.reload();
    const other = second.locator("article").filter({ hasText: tag });
    await edit(second, other, tag + " reviewed");
    await expect(other.locator(".author").first()).toHaveText("Alex Morgan");
    await button(other, "Comments").click();
    await other
      .getByLabel("Comment", { exact: true })
      .fill("Thanks for sharing!");
    await button(other, "Send comment").click();
    await expect(other.locator(".reply")).toContainText("Thanks for sharing!");
    await button(other, "Like").click();
    await expect(button(other, "Unlike")).toHaveText("1");
    await expect(button(other, "Unlike")).toBeEnabled();
    const [record] = await database()
      .select()
      .from(posts)
      .where(eq(posts.body, tag + " reviewed"));
    const duplicate = await second.request.post("/api", {
      headers: { origin: baseURL! },
      data: { id: record.id, action: "like", liked: true },
    });
    expect(duplicate.ok()).toBeTruthy();
    await second.reload();
    await expect(button(other, "Unlike")).toHaveText("1");
    await page.reload();
    await expect(row).toContainText("reviewed");
    await expect(button(row, "Like")).toHaveText("1");
    await button(row, "Comments").click();
    await expect(row.locator(".reply")).toContainText("Maya Chen");
    await button(other, "Unlike").click();
    await expect(button(other, "Like")).toBeEnabled();
    await expect(button(other, "Like")).toHaveText("0");
    await other.locator(".author").first().click();
    await expect(second.locator(".profile")).toContainText("6 posts");
    await expect(second.locator("article")).toHaveCount(6);
    await remove(second, other);
    await expect(second.locator(".profile")).toContainText("5 posts");
    await page.reload();
    await expect(row).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await second.close();
    for (const body of [tag, tag + " reviewed"])
      await database().delete(posts).where(eq(posts.body, body));
  }
});
test("a failed like rolls back and shows feedback", async ({ page }) => {
  await login(page, "alex@example.com", process.env.DEMO_ONE!);
  const row = page.locator("article").first();
  const before = await row.locator(".heart").textContent();
  await page.route("**/api", (route) =>
    route.fulfill({ status: 503, json: { error: "Try again later" } }),
  );
  await row.locator(".heart").click();
  await expect(page.getByRole("status")).toContainText("Try again later");
  await expect(row.locator(".heart")).toHaveText(before!);
});
