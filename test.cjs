const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
(async () => {
  const child = spawn(
    ...[
      "python",
      [
        "-m",
        "http.server",
        "4314",
        "--bind",
        "127.0.0.1",
        "--directory",
        "public",
      ],
    ],
    { stdio: "inherit", env: { ...process.env, ...{} } },
  );
  let browser;
  try {
    browser = await chromium.launch({ channel: "msedge" });
    const p = await browser.newPage();
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const url = "http://127.0.0.1:4314";
    for (let i = 0; i < 60; i++) {
      if (child.exitCode !== null) throw Error("Server stopped");
      try {
        await p.goto(url);
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    const click = (id) => p.click("#" + id),
      fill = (id, v) => p.fill("#" + id, v),
      see = (t) => p.getByText(t, { exact: false }).first().waitFor();
    await click("read");
    await see("No supported");
    await fill("password", "example passphrase");
    await fill("message", "Secret 🌱");
    await see("11 / ");
    await click("hide");
    await see("Note sealed");
    await p.screenshot({ path: "preview.png", fullPage: true });
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("save"),
    ]);
    await p.reload();
    await p.setInputFiles("#file", {
      name: "note.png",
      mimeType: "image/png",
      buffer: require("fs").readFileSync(await download.path()),
    });
    await fill("password", "another password");
    await click("read");
    await see("Incorrect passphrase");
    await fill("password", "example passphrase");
    await click("read");
    await see("Note recovered");
    assert.equal(await p.inputValue("#message"), "Secret 🌱");
    await click("clear");
    assert.equal(await p.inputValue("#message"), "");
    assert.equal(await p.inputValue("#password"), "");
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(child.exitCode, null);
    assert.deepEqual(errors, []);
    console.log("PASS StegoVault");
  } finally {
    child.kill();
    await browser?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
