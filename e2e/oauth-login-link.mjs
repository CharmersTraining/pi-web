import assert from "node:assert/strict";

// A subscription sign-in keeps a link to the login page while it waits for the
// pasted code. Anthropic's browser login runs locally up to that point: pi
// listens on a loopback port and reports the page's address, so no account or
// network is needed.
export async function checkOAuthLoginLink(page) {
  const context = page.context();
  const loginPage = "https://claude.ai/oauth/**";
  // The page also tries window.open(), which Playwright allows; keep that tab offline.
  await context.route(loginPage, (route) => route.abort());
  const closePopup = (popup) => { popup.close().catch(() => {}); };
  context.on("page", closePopup);
  const settings = page.getByRole("dialog", { name: "Settings", exact: true });
  try {
    const sidebar = page.getByRole("button", { name: "Show sidebar", exact: true });
    if (await sidebar.isVisible()) await sidebar.click();
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    const section = settings.getByRole("combobox", { name: "Settings", exact: true });
    if (await section.isVisible()) await section.selectOption("models");
    else await settings.getByRole("button", { name: "Models", exact: true }).click();
    await settings.getByRole("button", { name: "Add provider", exact: true }).click();
    await page.getByText("Anthropic (Claude Pro/Max)", { exact: true }).click();
    await settings.getByRole("button", { name: "Login", exact: true }).click();
    await settings.getByRole("button", { name: "Browser login (default)", exact: true }).click();
    // pi asks for the code straight after it reports the login page.
    await settings.getByText("Complete login in your browser, or paste the authorization code / redirect URL here:", { exact: true }).waitFor();
    const link = settings.locator(".oauth-paste-panel a");
    await link.waitFor();
    assert.match(await link.getAttribute("href"), /^https:\/\/claude\.ai\/oauth\/authorize\?/);
    await settings.getByRole("button", { name: "Cancel", exact: true }).click();
    await settings.getByRole("button", { name: "Login", exact: true }).waitFor();
    await settings.getByRole("button", { name: "Close", exact: true }).click();
    console.log(`PASS: ${page.viewportSize().width}px sign-in keeps the login page link while it waits for a code`);
  } finally {
    context.off("page", closePopup);
    await context.unroute(loginPage);
  }
}
