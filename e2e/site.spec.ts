import { expect, test } from "@playwright/test";

async function waitForMsw(page: import("@playwright/test").Page) {
  await expect(page.getByText("MSW live")).toBeVisible();
}

test("renders the SSR catalog without browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await waitForMsw(page);

  await expect(
    page.getByRole("heading", { name: "Find your next unforgettable book." }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Left Hand of Darkness" })).toBeVisible();
  await expect(page.getByText("6 books on the shelf")).toBeVisible();
  expect(errors).toEqual([]);
});

test("searches and filters the catalog through MSW", async ({ page }) => {
  await page.goto("/");
  await waitForMsw(page);

  await page.getByLabel("Search the shelf").fill("kindred");
  await expect(page.getByRole("heading", { name: "Kindred" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Left Hand of Darkness" })).not.toBeVisible();

  await page.getByLabel("Search the shelf").fill("");
  await page.getByLabel("Genre").selectOption("Fantasy");
  await expect(page.getByRole("heading", { name: "The Name of the Wind" })).toBeVisible();
  await expect(page.getByText("1 books on the shelf")).toBeVisible();
});

test("creates, edits, and deletes a review", async ({ page }) => {
  await page.goto("/books/kindred");
  await waitForMsw(page);

  await page.getByRole("button", { name: "Write a review" }).click();
  await page.getByLabel("Your name").fill("E2E Reader");
  await page.getByLabel("Review title").fill("An E2E favorite");
  await page
    .getByLabel("Review", { exact: true })
    .fill("This review was created by the Playwright suite.");
  await page.getByRole("button", { name: "Publish review" }).click();

  const review = page.getByRole("article").filter({ hasText: "An E2E favorite" });
  await expect(review).toBeVisible();

  await review.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Review title").fill("An updated E2E favorite");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("An updated E2E favorite")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  const updatedReview = page.getByRole("article").filter({ hasText: "An updated E2E favorite" });
  await updatedReview.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("An updated E2E favorite")).not.toBeVisible();
});

test("persists favorites across reloads", async ({ page }) => {
  await page.goto("/");
  await waitForMsw(page);

  await page.getByRole("button", { name: /Add The Left Hand of Darkness to favorites/ }).click();
  await page.reload();
  await waitForMsw(page);

  await expect(
    page.getByRole("button", {
      name: /Remove The Left Hand of Darkness from favorites/,
    }),
  ).toBeVisible();
});

test("controls failures and recovers from the playground", async ({ page }) => {
  await page.goto("/playground");
  await waitForMsw(page);

  await page.getByLabel(/Artificial latency/).fill("800");
  await page.getByLabel("Failure mode").selectOption("server");
  await page.getByRole("button", { name: "Apply behavior" }).click();
  await expect(page.getByText("Mock behavior updated.")).toBeVisible();

  await page.getByRole("link", { name: "Library", exact: true }).click();
  await expect(page.getByText("Simulated server failure")).toBeVisible();

  await page.getByRole("link", { name: "MSW Playground" }).click();
  await page.getByLabel("Failure mode").selectOption("none");
  await page.getByRole("button", { name: "Apply behavior" }).click();
  await page.getByRole("link", { name: "Library", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The Left Hand of Darkness" })).toBeVisible();

  await page.getByRole("link", { name: "MSW Playground" }).click();
  await expect(page.getByRole("table")).toContainText("/api/books");
});

test("resets the mock environment", async ({ page }) => {
  await page.goto("/playground");
  await waitForMsw(page);

  await page.getByLabel(/Artificial latency/).fill("1200");
  await page.getByLabel("Failure mode").selectOption("network");
  await page.getByRole("button", { name: "Apply behavior" }).click();
  await expect(page.getByText("Mock behavior updated.")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset everything" }).click();
  await expect(page.getByText("Mock environment restored to its seed state.")).toBeVisible();
  await expect(page.getByLabel(/Artificial latency/)).toHaveValue("350");
  await expect(page.getByLabel("Failure mode")).toHaveValue("none");
});

test("has no horizontal overflow on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await waitForMsw(page);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
