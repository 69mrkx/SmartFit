import { expect, test } from "@playwright/test";

// Prova di fumo dello scaffold: il server parte e risponde. I casi di test di
// sistema della TCS (TC_GAC_*, TC_PC_*, TC_SA_*, TC_CA_*) arriveranno con le pagine.
test("la home page risponde", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "SmartFit" })).toBeVisible();
});
