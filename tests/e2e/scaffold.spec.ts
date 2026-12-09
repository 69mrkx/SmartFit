import { expect, test } from "@playwright/test";

// Prova di fumo: il server parte e chi non ha una sessione arriva al login.
test("senza sessione la home porta al login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Accedi" })).toBeVisible();
});
