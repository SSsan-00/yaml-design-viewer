const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const {readFile} = require('node:fs/promises');

(async () => {
  const publicUrl = process.argv[2];
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_PATH || undefined});
  try {
    const context = await browser.newContext({offline: !publicUrl, viewport: {width: 390, height: 844}, acceptDownloads: true});
    const page = await context.newPage();
    const errors = [], http = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {if (/^https?:/.test(request.url())) http.push(request.url());});
    await page.goto(publicUrl || pathToFileURL(resolve(__dirname, '../index.html')).href);
    const click = name => page.getByRole('button', {name, exact: true}).click();
    const text = async (selector, expected) => assert.match(await page.locator(selector).textContent(), expected);
    await text('h1', /備品予約/);
    assert.equal(await page.getByRole('tab').count(), 3);
    await page.getByRole('tab', {name:'項目'}).press('ArrowRight');
    assert.equal(await page.getByRole('tab', {name:'処理'}).getAttribute('aria-selected'), 'true');
    await page.getByRole('link', {name:'↗ E-01', exact:true}).click();
    assert.equal(await page.getByRole('tab', {name:'エラー'}).getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#ref-E-01').evaluate(el => document.activeElement === el), true);
    await page.getByRole('link', {name:'↗ DATE', exact:true}).click();
    assert.equal(await page.locator('#ref-DATE').evaluate(el => document.activeElement === el), true);
    await click('AI向けプロンプト');
    const p = await page.locator('#prompt-body').inputValue();
    assert.match(p, /version: 1/);
    assert.match(p, /備品予約/);
    assert.ok(!p.includes('__EXAMPLE_FOR_PROMPT__'));
    await click('閉じる');
    assert.equal(await page.locator('dialog').isVisible(), false);
    await click('YAMLを編集');
    const editor = page.getByRole('textbox', {name:'YAMLの原文'});
    const initial = await editor.inputValue();
    const bad = [
      [initial.replace('refs: [E-02]', 'refs: [ABSENT]'), /参照先がありません: ABSENT/],
      [initial.replace('id: DATE', 'id: ITEM'), /IDが重複/],
      ['title: x\ntitle: y', /YAML 2行/],
      [initial.replace('version: 1', 'version: "1"'), /対応する形式は 1/],
      [initial.replace('title: 備品予約', 'title: !custom x'), /YAML/],
      [initial.replace('title: 備品予約', 'title: *id'), /YAML/],
      [initial.replace('type: steps', 'type: html'), /text \/ steps \/ table/],
    ];
    for (const [draft, expected] of bad) {
      await editor.fill(draft);
      await click('プレビューに反映');
      await text('#status', expected);
      await text('h1', /備品予約/);
      assert.equal(await page.getByRole('button',{name:'YAMLを保存'}).isDisabled(), true);
    }
    const valid = initial.replace('title: 備品予約', "title: '<img src=x onerror=alert(1)>'");
    await editor.fill(valid);
    await click('プレビューに反映');
    await text('h1', /<img src=x onerror=alert\(1\)>/);
    assert.equal(await page.locator('h1 img').count(), 0);
    const pending = page.waitForEvent('download');
    await click('YAMLを保存');
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'sample.yaml');
    assert.equal(await readFile(await download.path(), 'utf8'), valid);
    page.once('dialog', d => d.accept());
    await page.locator('#file').setInputFiles({name:'draft.yaml', mimeType:'text/yaml', buffer:Buffer.from(initial.replace('備品予約','貸出管理'))});
    await page.waitForFunction(() => document.querySelector('h1').textContent === '貸出管理');
    await text('#status', /draft.yaml/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    if (!publicUrl) assert.deepEqual(http, []);
    else assert.deepEqual(http, [publicUrl]);
    console.log('PASS browser: tabs, keyboard, cross-tab references, prompt, 7 invalid cases, escaped text, YAML save/open, mobile width, no external requests');
    if (publicUrl) {
      const saving = page.waitForEvent('download');
      await page.getByRole('link', {name:'HTMLを保存'}).click();
      assert.equal((await saving).suggestedFilename(), 'index.html');
      console.log('PASS GitHub Pages: single HTML download');
    }
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
