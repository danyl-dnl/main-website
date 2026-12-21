import { chromium } from "playwright";
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const browser = await chromium.launch();
try {
  for (const [name, width, height, dpr] of [
    ["hero-poster", 1600, 900, 1],
    ["hero-poster-mobile", 390, 844, 2],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
    await page.goto(`${process.env.POSTER_URL || "http://127.0.0.1:3000"}/?debug=1&freeze=1&p=1`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "*{visibility:hidden!important} canvas{visibility:visible!important}" });
    const screenshot = await page.screenshot();
    await writeFile(`src/app/assets/${name}.webp`, await sharp(screenshot).webp({ quality: 82 }).toBuffer());
    await page.close();
  }
} finally {
  await browser.close();
}
