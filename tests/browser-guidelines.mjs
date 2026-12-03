// Public editorial terms only. Does not authenticate or write any production data.
import { chromium } from 'playwright';
import serverChromium from '@sparticuz/chromium';
import { strict as assert } from 'node:assert';

const browser = await chromium.launch({ executablePath: await serverChromium.executablePath(), args: serverChromium.args, headless: true });
try {
  for (const width of [360, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto((process.env.QA_BASE_URL ?? 'http://127.0.0.1:3010') + '/#panduan');
    await page.evaluate(() => document.fonts.ready);
    for (const [id, count] of [['jurnalistik', 11], ['visual-art', 10], ['gambar-mewarnai', 10]]) {
      const card = page.locator(`#ketentuan-${id}`);
      assert.equal(await card.locator('ol > li').count(), count);
      await card.getByRole('heading').waitFor();
    }
    assert.match(await page.locator('#ketentuan-jurnalistik').innerText(), /1\.000 karakter, termasuk spasi/);
    assert.match(await page.locator('#ketentuan-gambar-mewarnai').innerText(), /Before.*After/s);
    assert.match(await page.locator('.editorial-guidelines-note').innerText(), /belum menerapkan batas 1\.000/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.close();
    console.log(`PASS C–E editorial terms and layout at ${width}px`);
  }
} finally { await browser.close(); }
