'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const criterion = {
  id: 'focus-retained-before-typing',
  requirement: 'A background refresh preserves the focused input before the user has typed.',
  initialState: 'Picking-note input focused and blank.',
  action: 'Wait for the simulated background inventory refresh, without typing.',
  pass: 'The update completed, the same DOM node remains focused, and it accepts the first keystroke.'
};

async function run() {
  const output = path.join(__dirname, 'evidence');
  await fs.mkdir(output, { recursive: true });
  const executablePath = process.env.UITRACEBENCH_CHROMIUM_EXECUTABLE;
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  try {
    const rows = [];
    for (const viewport of [{ width: 1060, height: 850 }, { width: 390, height: 844 }]) {
      for (const variant of ['buggy', 'fixed']) {
        const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
        try {
          await page.goto(pathToFileURL(path.join(__dirname, 'index.html')).href);
          const pane = page.locator('#' + variant);
          const input = pane.getByRole('textbox', { name: 'Picking note' });
          const base = `${viewport.width}-${variant}`;
          const shot = (moment) => pane.screenshot({ path: path.join(output, `${base}-${moment}.png`), animations: 'disabled' });
          const before = async () => {
            await pane.getByRole('button', { name: /^Replay/ }).click();
            await pane.locator('input:focus').waitFor({ state: 'visible', timeout: 1200 });
            assert.equal(await input.inputValue(), '');
          };
          await before();
          const startingInput = await input.elementHandle();
          assert.ok(startingInput, 'the starting input must exist');
          await shot('before');
          await page.waitForFunction(id => document.getElementById(id).dataset.run === 'done', variant, { timeout: 6000 });
          const observed = await pane.evaluate(el => ({
            updateCount: Number(el.querySelector('.counter').textContent),
            preFocused: el.dataset.preFocused === 'true',
            preTyped: el.dataset.preTyped === 'true',
            stillFocused: document.activeElement === el.querySelector('input'),
            activeTag: document.activeElement?.tagName ?? null
          }));
          observed.sameNode = await startingInput.evaluate((node, id) => node === document.getElementById(id).querySelector('input'), variant);
          await startingInput.dispose();
          await shot('after');
          await page.keyboard.type('A');
          const acceptsFirstKey = (await input.inputValue()) === 'A';
          const pass = observed.updateCount === 1 && observed.preFocused && !observed.preTyped &&
            observed.sameNode && observed.stillFocused && acceptsFirstKey;
          assert.equal(observed.updateCount, 1, 'refresh must actually happen');
          assert.equal(observed.preFocused, true, 'initial focus must exist');
          assert.equal(observed.preTyped, false, 'this case must test before typing');
          assert.equal(observed.sameNode, variant === 'fixed', `${base}: same node`);
          assert.equal(observed.stillFocused, variant === 'fixed', `${base}: DOM focus`);
          assert.equal(acceptsFirstKey, variant === 'fixed', `${base}: first keystroke`);
          assert.equal(pass, variant === 'fixed', `${base}: criterion outcome`);
          rows.push({ variant, viewport, pass, observed: { ...observed, acceptsFirstKey },
            screenshots: { before: base + '-before.png', after: base + '-after.png' } });
        } finally { await page.close(); }
      }
    }
    const report = { fixture: 'index.html', browser: browser.version(), criterion, rows,
      limitations: 'Synthetic Chromium replay only. No aesthetic assessment, full accessibility audit, or physical-device test.' };
    await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    const cell = v => String(v);
    const reportMd = [
      '# UITraceBench replay evidence', '', 'Browser: Chromium ' + report.browser, '',
      '**Criterion:** ' + criterion.requirement, '', criterion.action, '',
      '| Viewport | Fixture | Criterion | Same DOM node | Still focused | First key accepted | Evidence |',
      '|---|---|---|---|---|---|---|',
      ...rows.map(r => `| ${r.viewport.width}×${r.viewport.height} | ${r.variant} | ${r.pass ? 'PASS' : 'FAIL (expected)'} | ${cell(r.observed.sameNode)} | ${cell(r.observed.stillFocused)} | ${cell(r.observed.acceptsFirstKey)} | [Before](${r.screenshots.before}) · [After](${r.screenshots.after}) |`),
      '', report.limitations, ''
    ].join('\n');
    await fs.writeFile(path.join(output, 'report.md'), reportMd);
    console.log(reportMd);
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
