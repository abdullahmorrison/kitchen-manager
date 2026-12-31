import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "./helpers";

/** A video of a barcode, for the browser to use as its camera. */
function film(file: string, digits: string) {
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const flip = (s: string) => s.replace(/./g, (b) => (b === "0" ? "1" : "0"));
  const back = (s: string) => [...s].reverse().join("");
  const sides = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][Number(digits[0])];
  const d = [...digits].map(Number);
  const bars = `101${d.slice(1, 7).map((n, i) => (sides[i] === "L" ? L[n] : back(flip(L[n])))).join("")}01010${d.slice(7).map((n) => flip(L[n])).join("")}101`;
  const [w, h, thick] = [640, 480, 4];
  const left = Math.round((w - bars.length * thick) / 2);
  const row = Buffer.from(Array.from({ length: w }, (_, x) => (bars[Math.floor((x - left) / thick)] === "1" && x >= left ? 20 : 230)));
  const blank = Buffer.alloc(w, 230);
  const picture = Buffer.concat([...Array.from({ length: h }, (_, y) => (y > 120 && y < 360 ? row : blank)), Buffer.alloc((w * h) / 2, 128)]);
  mkdirSync("e2e/.data", { recursive: true });
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${w} H${h} F10:1 Ip A1:1 C420jpeg\n`), ...Array.from({ length: 5 }, () => [Buffer.from("FRAME\n"), picture]).flat()]));
}

const VIDEO = `${process.cwd()}/e2e/.data/barcode.y4m`;
film(VIDEO, "0070038640349");
test.use({ permissions: ["camera"], launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${VIDEO}`] } });

test("a scanned product is looked up, checked and added, and known the next time", async ({ page }) => {
  await page.goto("/pantry");
  await page.getByRole("button", { name: "Add to pantry" }).click();
  await page.getByRole("button", { name: "Scan a barcode" }).click();
  const sheet = page.getByRole("dialog", { name: "Add to pantry" });
  await expect(sheet.getByText("On the packet: Best Choice Organic Whole Milk")).toBeVisible();
  // It's the milk that's already in the pantry. This one gets a name of its own.
  await expect(sheet.getByLabel("Name")).toHaveValue("Milk");
  await sheet.getByLabel("Name").fill("Farm milk");
  await sheet.getByRole("button", { name: "Add to pantry" }).click();

  // The camera is on for the next one, and doesn't mind this packet still being there.
  await expect(page.getByText("Added Farm milk. Scan the next one.")).toBeVisible();
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Farm milk" })).toBeVisible();

  await page.getByRole("button", { name: "Add to pantry" }).click();
  await page.getByRole("button", { name: "Scan a barcode" }).click();
  await expect(sheet.getByText("You’ve scanned this before")).toBeVisible();
  await expect(sheet.getByLabel("Name")).toHaveValue("Farm milk");
});
