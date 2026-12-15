// Optional browser checks. The published guide itself has no Node dependency.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const { chromium } = require('playwright-core')

const site = pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href

async function inspect(page, width) {
  const pick = selector => page.locator(selector)
  const click = selector => pick(selector).click()
  const text = selector => pick(selector).textContent()
  const checkWidth = async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, page.url())
  }
  await page.goto(site + '#case')
  assert.equal(await pick('#case').getAttribute('lang'), 'zh-CN')
  await click('#rc-retry')
  assert.equal(await text('#rc-state'), 'Unknown')
  await click('[data-answer=DefinitelyAbsent]')
  for (const [guard, reason] of [['changed', 'IntentConflict'], ['revoked', 'Unauthorized']]) {
    await pick('#rc-condition').selectOption(guard)
    await click('#rc-retry')
    assert.ok((await text('#rc-reason')).includes(reason))
    assert.equal(await text('#rc-count'), '1')
    await checkWidth()
  }
  await pick('#rc-condition').selectOption('same')
  await click('#rc-retry')
  assert.equal(await text('#rc-state'), 'Sent')
  await click('#case [data-lang=en]')
  assert.equal(await text('#rc-count'), '2')
  await click('#rc-reset')
  await click('[data-answer=Indeterminate]')
  assert.equal(await text('#rc-state'), 'Unknown')
  await click('[data-answer=Confirmed]')
  assert.equal(await text('#rc-state'), 'Confirmed')

  await click('.rc-actions a[href="#investigation"]')
  assert.equal(await pick('#investigation').getAttribute('lang'), 'en')
  await click('#investigation [data-lang="zh-CN"]')
  const scenes = await pick('[data-finding]').evaluateAll(items => items.map(item => [
    item.dataset.finding, Array.from(item.querySelectorAll('a'), a => a.hash),
  ]))
  assert.equal(scenes.length, 6)
  const controls = {
    '#probe-owner': ['[data-ctrl=resource]', 'foreign'],
    '#probe-deployment': ['#ws-software-target', 'kubernetes'],
    '#probe-storage': ['#ws-event', 'restart'],
    '#probe-message': ['#proto-actual-failure', true],
    '#probe-evidence': ['#journey-scenario', 'weak'],
    '#probe-effects': ['#backend-scenario', 'effects'],
    '#probe-approval': ['#pattern-tab-human', 'true'],
    '#probe-integration': ['#land-tab-langgraph', 'true'],
  }
  for (const [scene, links] of scenes) {
    await click('.iq-console a[href="#diagnose-' + scene + '"]')
    const target = '[data-finding="' + scene + '"]'
    await pick(target).waitFor()
    await checkWidth()
    for (const link of links) {
      await click(target + ' a[href="' + link + '"]')
      await page.waitForURL(site + link)
      await pick(link).waitFor({ state: 'attached' })
      if (link.startsWith('#trace-')) {
        await page.waitForFunction(hash => document.getElementById('case-permalink').hash === hash, link)
        assert.equal(await pick('#case-path').inputValue(), link.split('-')[2])
      } else if (controls[link]) {
        const [selector, expected] = controls[link]
        await page.waitForFunction(([selector, value]) => {
          const el = document.querySelector(selector)
          return el && (el.type === 'checkbox' ? el.checked : el.getAttribute('aria-selected') ?? el.value) === value
        }, [selector, expected])
      }
      await checkWidth()
      await page.goBack()
      await pick(target).waitFor()
    }
  }
  const answers = new Set()
  const branches = await pick('.case-deep-link .iq-marker').evaluateAll(nodes => nodes.map(n => n.id))
  for (const branch of branches) {
    await page.goto(site + '#' + branch)
    await page.waitForFunction(id => document.getElementById('case-permalink').hash === '#' + id, branch)
    assert.equal(await pick('#case-path').inputValue(), branch.split('-')[2])
    answers.add(await text('#case-output-text'))
    await checkWidth()
  }
  assert.equal(answers.size, 15)
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const failures = []
  try {
    for (const width of [1440, 1024, 800, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(5000)
      page.on('pageerror', error => failures.push(error.message))
      await inspect(page, width)
      await page.close()
      console.log(width + 'px · 6 findings · 15 branches · retry guards · OK')
    }
    assert.deepEqual(failures, [])
  } finally {
    await browser.close()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
