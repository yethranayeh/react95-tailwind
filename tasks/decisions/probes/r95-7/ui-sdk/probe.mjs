// ui-sdk 0.1.0-beta.25 probe: positioning, focus, dismissal, touch, API fit.
// Drives real Chrome (no bundled browser) via playwright-core.
import { chromium } from "playwright-core"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const HERE = dirname(fileURLToPath(import.meta.url))
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const BASE = process.env.PROBE_URL ?? "http://localhost:5181"

let total = 0
let passed = 0
let failed = 0
const failures = []
const consoleLog = []

function log(line) {
  console.log(line)
}

function record(name, ok, detail) {
  total++
  if (ok) {
    passed++
    log(`PASS ${name}${detail === undefined ? "" : ` — ${detail}`}`)
  } else {
    failed++
    failures.push(`${name}${detail === undefined ? "" : ` — ${detail}`}`)
    log(`FAIL ${name}${detail === undefined ? "" : ` — ${detail}`}`)
  }
}

const j = (value) => JSON.stringify(value)

function attachConsole(page, label) {
  page.on("console", (msg) => {
    const entry = { probe: label, type: msg.type(), text: msg.text() }
    consoleLog.push(entry)
  })
  page.on("pageerror", (err) => {
    consoleLog.push({ probe: label, type: "pageerror", text: String(err) })
  })
}

/** tag + id + the attributes that matter, for "where is focus". */
async function activeInfo(page) {
  return page.evaluate(() => {
    const el = document.activeElement
    if (!el) return { tag: null, note: "no activeElement" }
    const attrs = {}
    for (const a of el.attributes) attrs[a.name] = a.value
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      text: (el.textContent ?? "").slice(0, 40),
      attrs,
      isBody: el === document.body,
    }
  })
}

async function waitForAttr(page, selector, attr, timeout = 3000) {
  await page.waitForFunction(
    ([sel, a]) => {
      const el = document.querySelector(sel)
      return !!el && el.hasAttribute(a)
    },
    [selector, attr],
    { timeout }
  )
}

const launchArgs = { executablePath: CHROME, headless: true }

/* ================================================================== */
/* Probe A: positioning at a viewport edge                            */
/* ================================================================== */

async function probeA(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  attachConsole(page, "A")
  await page.goto(`${BASE}/?probe=a`)
  await page.waitForSelector("#a-trigger")

  const bodyBefore = await page.evaluate(() => ({
    count: document.body.children.length,
    tags: [...document.body.children].map((el) => el.tagName.toLowerCase()),
  }))

  const triggerRect = await page.evaluate(() => {
    const r = document.getElementById("a-trigger").getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left }
  })
  log(`INFO A trigger rect ${j(triggerRect)}`)

  await page.click("#a-trigger")
  await waitForAttr(page, "#a-content", "data-side")
  await page.waitForTimeout(120)

  const open = await page.evaluate(() => {
    const el = document.getElementById("a-content")
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    const chain = []
    let node = el.parentElement
    while (node) {
      chain.push(
        node.tagName.toLowerCase() +
          [...node.attributes]
            .map((a) => `[${a.name}="${a.value}"]`)
            .join("")
      )
      node = node.parentElement
    }
    let popoverOpen = null
    let popoverOpenError = null
    try {
      popoverOpen = el.matches(":popover-open")
    } catch (err) {
      popoverOpenError = String(err)
    }
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      rect: { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left },
      fullyInside:
        r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight,
      dataSide: el.getAttribute("data-side"),
      dataAlign: el.getAttribute("data-align"),
      dataSlot: el.getAttribute("data-slot"),
      position: cs.position,
      availableHeight: cs.getPropertyValue("--available-height").trim(),
      availableWidth: cs.getPropertyValue("--available-width").trim(),
      anchorWidth: cs.getPropertyValue("--anchor-width").trim(),
      transformOrigin: cs.getPropertyValue("--transform-origin").trim(),
      maxHeight: cs.maxHeight,
      overflowY: cs.overflowY,
      popoverAttr: el.getAttribute("popover"),
      popoverOpen,
      popoverOpenError,
      ancestorChain: chain,
      bodyChildren: document.body.children.length,
      bodyChildTags: [...document.body.children].map((e) => e.tagName.toLowerCase() + (e.getAttribute("data-slot") ? `[data-slot=${e.getAttribute("data-slot")}]` : "")),
      parentIsBody: el.parentElement === document.body,
    }
  })

  log(`INFO A innerWidth/innerHeight ${open.innerWidth}x${open.innerHeight}`)
  log(`INFO A trigger rect ${j(triggerRect)}`)
  log(`INFO A content rect ${j(open.rect)}`)
  log(`INFO A data-side=${open.dataSide} data-align=${open.dataAlign} position=${open.position}`)
  log(`INFO A --available-height=${open.availableHeight} --available-width=${open.availableWidth} --anchor-width=${open.anchorWidth}`)
  log(`INFO A --transform-origin=${open.transformOrigin}`)
  log(`INFO A max-height=${open.maxHeight} overflow-y=${open.overflowY}`)
  log(`INFO A popover attr=${j(open.popoverAttr)} :popover-open=${j(open.popoverOpen)}`)
  log(`INFO A ancestor chain: ${open.ancestorChain.join(" < ")}`)
  log(`INFO A body children before=${j(bodyBefore)} after=${j(open.bodyChildTags)}`)

  record("A content is open", open.rect.width > 0 && open.rect.height > 0, `rect ${j(open.rect)}`)
  record("A content fully inside 800x600 viewport", open.fullyInside, `left=${open.rect.left} top=${open.rect.top} right=${open.rect.right} bottom=${open.rect.bottom}`)
  record(
    "A flipped away from bottom (data-side !== requested bottom)",
    open.dataSide === "top",
    `data-side=${open.dataSide} (requested side="bottom")`
  )
  record("A align preserved as start", open.dataAlign === "start", `data-align=${open.dataAlign}`)
  record("A computed position is fixed", open.position === "fixed", open.position)
  record("A provides --available-height", /^\d+(\.\d+)?px$/.test(open.availableHeight), open.availableHeight)
  record("A provides --available-width", /^\d+(\.\d+)?px$/.test(open.availableWidth), open.availableWidth)
  record("A provides --transform-origin", open.transformOrigin.length > 0, open.transformOrigin)
  record("A content is in the top layer (:popover-open)", open.popoverOpen === true, j({ popoverOpen: open.popoverOpen, popoverAttr: open.popoverAttr, error: open.popoverOpenError }))
  record("A content renders in place, not in a body-level portal", open.parentIsBody === false, `ancestor chain: ${open.ancestorChain.join(" < ")}`)
  record(
    "A document.body children unchanged on open",
    open.bodyChildren === bodyBefore.count,
    `before=${bodyBefore.count} after=${open.bodyChildren}`
  )

  await page.screenshot({ path: join(HERE, "edge.png") })
  log(`INFO A screenshot written to edge.png`)

  // Resize while open.
  await page.setViewportSize({ width: 400, height: 300 })
  await page.waitForTimeout(400)
  const resized = await page.evaluate(() => {
    const el = document.getElementById("a-content")
    const r = el.getBoundingClientRect()
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      rect: { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left },
      fullyInside: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight,
      dataSide: el.getAttribute("data-side"),
      dataAlign: el.getAttribute("data-align"),
      availableHeight: getComputedStyle(el).getPropertyValue("--available-height").trim(),
      maxHeight: getComputedStyle(el).maxHeight,
    }
  })
  log(`INFO A after resize 400x300: rect ${j(resized.rect)} data-side=${resized.dataSide} --available-height=${resized.availableHeight} max-height=${resized.maxHeight} fullyInside=${resized.fullyInside}`)
  record("A after resize to 400x300 content is still fully inside", resized.fullyInside, `rect ${j(resized.rect)} in ${resized.innerWidth}x${resized.innerHeight}`)
  record("A after resize data-side is still reported", resized.dataSide !== null, `data-side=${resized.dataSide}`)
  record(
    "A after resize available-height does not exceed the viewport",
    parseFloat(resized.availableHeight) <= resized.innerHeight,
    `--available-height=${resized.availableHeight} innerHeight=${resized.innerHeight}`
  )

  await page.close()
  return { triggerRect, open, resized, bodyBefore }
}

/* ------------------------------------------------------------------ */
/* Probe A2 (supplementary): the same edge case without CSS anchor    */
/* positioning, i.e. the JavaScript placement fallback.               */
/* ------------------------------------------------------------------ */

async function probeA2(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  attachConsole(page, "A2")
  await page.addInitScript(() => {
    const original = CSS.supports.bind(CSS)
    CSS.supports = (...args) => {
      const text = args.join(" ")
      if (text.includes("position-anchor") || text.includes("position-try") || text.includes("position-visibility")) return false
      return original(...args)
    }
  })
  await page.goto(`${BASE}/?probe=a`)
  await page.waitForSelector("#a-trigger")
  await page.click("#a-trigger")
  await waitForAttr(page, "#a-content", "data-side")
  await page.waitForTimeout(250)
  const state = await page.evaluate(() => {
    const el = document.getElementById("a-content")
    const r = el.getBoundingClientRect()
    return {
      rect: { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left },
      fullyInside: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight,
      dataSide: el.getAttribute("data-side"),
      position: getComputedStyle(el).position,
      styleAttr: el.getAttribute("style"),
      availableHeight: getComputedStyle(el).getPropertyValue("--available-height").trim(),
      transformOrigin: getComputedStyle(el).getPropertyValue("--transform-origin").trim(),
      anchorPositioning: /position-anchor/.test(el.getAttribute("style") ?? ""),
    }
  })
  log(`INFO A2 (no CSS anchor positioning) rect ${j(state.rect)} data-side=${state.dataSide} position=${state.position} --available-height=${state.availableHeight} --transform-origin=${state.transformOrigin}`)
  log(`INFO A2 inline style: ${state.styleAttr}`)
  record("A2 JS fallback still places the content inside the viewport", state.fullyInside, `rect ${j(state.rect)}`)
  record("A2 JS fallback reports data-side=top", state.dataSide === "top", `data-side=${state.dataSide}`)
  record(
    "A2 JS fallback writes resolved pixel geometry instead of CSS anchor functions",
    state.anchorPositioning === false && /inset:\s*-?\d/.test(state.styleAttr),
    state.styleAttr
  )
  await page.screenshot({ path: join(HERE, "edge-no-anchor.png") })
  await page.close()
}

/* ================================================================== */
/* Probe B: focus and dismissal                                       */
/* ================================================================== */

async function probeB(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  attachConsole(page, "B")
  await page.goto(`${BASE}/?probe=b`)
  await page.waitForSelector("#b-trigger")

  const before = await activeInfo(page)
  log(`INFO B activeElement before open: ${j(before)}`)

  const clearReasons = () => page.evaluate(() => window.__clearReasons())
  const reasons = () => page.evaluate(() => window.__reasons.splice(0, window.__reasons.length))

  // --- open with keyboard ---
  await clearReasons()
  await page.focus("#b-trigger")
  await page.keyboard.press("Enter")
  await waitForAttr(page, "#b-content", "data-side")
  await page.waitForTimeout(80)
  const afterOpen = await activeInfo(page)
  const focusInside = await page.evaluate(() => {
    const content = document.getElementById("b-content")
    return content.contains(document.activeElement)
  })
  log(`INFO B activeElement immediately after open: ${j(afterOpen)} (inside content=${focusInside})`)
  record("B opening moves focus into the content", focusInside, `active=${afterOpen.tag}#${afterOpen.id}`)

  // --- Escape ---
  await clearReasons()
  await page.keyboard.press("Escape")
  await page.waitForTimeout(200)
  const afterEscapeReasons = await reasons()
  const afterEscape = await activeInfo(page)
  const closedAfterEscape = await page.evaluate(() => !document.getElementById("b-content"))
  log(`INFO B onOpenChange after Escape: ${j(afterEscapeReasons)}`)
  log(`INFO B activeElement after Escape: ${j(afterEscape)}`)
  record("B Escape closes the popover", closedAfterEscape, `content removed=${closedAfterEscape}`)
  record("B Escape reason is escape-key", afterEscapeReasons.some((r) => r.reason === "escape-key"), j(afterEscapeReasons.map((r) => r.reason)))
  record("B focus returns to the trigger after Escape", afterEscape.id === "b-trigger", `${afterEscape.tag}#${afterEscape.id}`)

  // --- outside press ---
  await clearReasons()
  await page.click("#b-trigger")
  await waitForAttr(page, "#b-content", "data-side")
  await page.waitForTimeout(80)
  const beforeOutside = await activeInfo(page)
  await page.mouse.click(400, 400)
  await page.waitForTimeout(200)
  const afterOutsideReasons = await reasons()
  const afterOutside = await activeInfo(page)
  log(`INFO B focused inside popover before outside press: ${j(beforeOutside)}`)
  log(`INFO B onOpenChange after outside press: ${j(afterOutsideReasons)}`)
  log(`INFO B activeElement after outside press: ${j(afterOutside)}`)
  record("B outside press closes the popover", await page.evaluate(() => !document.getElementById("b-content")), "")
  record("B outside press reason is outside-press", afterOutsideReasons.some((r) => r.reason === "outside-press"), j(afterOutsideReasons.map((r) => r.reason)))
  record("B focus returns to the trigger after an outside press", afterOutside.id === "b-trigger", `${afterOutside.tag}#${afterOutside.id}`)

  // --- second press on the trigger ---
  await clearReasons()
  await page.click("#b-trigger")
  await waitForAttr(page, "#b-content", "data-side")
  await page.waitForTimeout(80)
  await page.click("#b-trigger")
  await page.waitForTimeout(200)
  const toggleReasons = await reasons()
  const afterToggle = await activeInfo(page)
  log(`INFO B onOpenChange after second trigger press: ${j(toggleReasons)}`)
  log(`INFO B activeElement after second trigger press: ${j(afterToggle)}`)
  record("B second trigger press closes the popover", await page.evaluate(() => !document.getElementById("b-content")), "")
  record("B second trigger press reason is trigger-press", toggleReasons.some((r) => r.reason === "trigger-press"), j(toggleReasons.map((r) => r.reason)))
  record("B focus is on the trigger after toggling closed", afterToggle.id === "b-trigger", `${afterToggle.tag}#${afterToggle.id}`)

  // --- Tab out (focus moving to another element) ---
  await clearReasons()
  await page.click("#b-trigger")
  await waitForAttr(page, "#b-content", "data-side")
  await page.waitForTimeout(80)
  const beforeTab = await activeInfo(page)
  const tabSteps = []
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab")
    await page.waitForTimeout(150)
    const step = await page.evaluate(() => {
      const content = document.getElementById("b-content")
      const active = document.activeElement
      return {
        inside: !!content && content.contains(active),
        active: active ? `${active.tagName.toLowerCase()}#${active.id}` : null,
        open: !!content,
      }
    })
    tabSteps.push(step)
    if (!step.open) break
  }
  const tabReasons = await reasons()
  const afterTab = await activeInfo(page)
  const stillOpen = await page.evaluate(() => !!document.getElementById("b-content"))
  log(`INFO B before Tab: ${j(beforeTab)}`)
  log(`INFO B Tab steps: ${j(tabSteps)}`)
  log(`INFO B onOpenChange after Tab out: ${j(tabReasons)}`)
  log(`INFO B activeElement after Tab out: ${j(afterTab)} stillOpen=${stillOpen}`)
  record("B Tab out of a non-modal popover closes it", !stillOpen, `steps=${j(tabSteps)}`)
  record(
    "B focus leaving reason is focus-out",
    tabReasons.some((r) => r.open === false && r.reason === "focus-out"),
    j(tabReasons.map((r) => [r.open, r.reason]))
  )
  record("B focus moved to the next element after Tab", afterTab.id !== "b-trigger", `${afterTab.tag}#${afterTab.id}`)

  await page.close()
  return {}
}

/* ================================================================== */
/* Probe C: Select on touch                                           */
/* ================================================================== */

async function selectState(page) {
  return page.evaluate(() => {
    const trigger = document.getElementById("c-trigger")
    const content = document.getElementById("c-content")
    const active = document.activeElement
    const activeDescOwner = document.querySelector("[aria-activedescendant]")
    const activeDesc = activeDescOwner?.getAttribute("aria-activedescendant") ?? null
    const activeDescEl = activeDesc ? document.getElementById(activeDesc) : null
    const highlighted = [
      ...document.querySelectorAll('[data-slot="select-item"][data-highlighted]'),
    ].map((el) => ({ text: el.textContent?.trim(), attrs: Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) }))
    const r = content ? content.getBoundingClientRect() : null
    return {
      // "open" is measured the way the docs describe it, not by element presence:
      // Select keeps a closed list in the page (hidden, data-closed, display:none).
      open: trigger?.getAttribute("aria-expanded") === "true",
      contentPresent: !!content,
      contentVisible: !!r && r.width > 0 && r.height > 0,
      contentAttrs: content ? Object.fromEntries([...content.attributes].map((a) => [a.name, a.value])) : null,
      contentDisplay: content ? getComputedStyle(content).display : null,
      triggerExpanded: trigger?.getAttribute("aria-expanded"),
      triggerActivedescendant: trigger?.getAttribute("aria-activedescendant"),
      activeElement: active ? { tag: active.tagName.toLowerCase(), id: active.id || null, slot: active.getAttribute("data-slot") } : null,
      activeDescendant: activeDesc,
      activeDescendantOwnerSlot: activeDescOwner?.getAttribute("data-slot") ?? null,
      activeDescendantText: activeDescEl?.textContent?.trim() ?? null,
      value: document.getElementById("c-value")?.textContent ?? null,
      highlighted,
      itemCount: document.querySelectorAll('[data-slot="select-item"]').length,
    }
  })
}

async function probeC(browser) {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 400, height: 800 },
    deviceScaleFactor: 2,
  })
  const page = await ctx.newPage()
  attachConsole(page, "C-touch")
  await page.goto(`${BASE}/?probe=c`)
  await page.waitForSelector("#c-trigger")
  const initial = await selectState(page)
  log(`INFO C touch: initial ${j(initial)}`)
  record("C touch context reports hasTouch", await page.evaluate(() => navigator.maxTouchPoints > 0 || "ontouchstart" in window), `maxTouchPoints=${await page.evaluate(() => navigator.maxTouchPoints)}`)

  await page.tap("#c-trigger")
  await page.waitForTimeout(300)
  const afterTapOpen = await selectState(page)
  log(`INFO C touch: after tap on trigger ${j(afterTapOpen)}`)
  record("C tap on the trigger opens the Select", afterTapOpen.open === true && afterTapOpen.contentVisible, `aria-expanded=${afterTapOpen.triggerExpanded} visible=${afterTapOpen.contentVisible}`)

  // Tap an item.
  const vue = page.locator('[data-slot="select-item"]', { hasText: "Vue" }).first()
  await vue.tap()
  await page.waitForTimeout(400)
  const afterTapItem = await selectState(page)
  log(`INFO C touch: after tap on "Vue" ${j(afterTapItem)}`)
  record("C tapping an item selects it", afterTapItem.value === "Vue", `#c-value=${j(afterTapItem.value)}`)
  record("C tapping an item closes the list", afterTapItem.open === false && afterTapItem.contentVisible === false, `aria-expanded=${afterTapItem.triggerExpanded} visible=${afterTapItem.contentVisible}`)
  record(
    "C closed Select content unmounts (docs: closed content unmounts after its exit animation, keepMounted defaults false)",
    afterTapItem.contentPresent === false,
    `element still in the DOM after close: present=${afterTapItem.contentPresent} display=${j(afterTapItem.contentDisplay)} attrs=${j(afterTapItem.contentAttrs)}`
  )
  const afterTapFocus = await activeInfo(page)
  log(`INFO C touch: activeElement after item tap ${j(afterTapFocus)}`)

  // Keyboard in the touch context (fresh page so the value is clean).
  await page.goto(`${BASE}/?probe=c`)
  await page.waitForSelector("#c-trigger")
  await page.evaluate(() => (window.__reasons = []))
  await page.focus("#c-trigger")
  await page.keyboard.press("Enter")
  await page.waitForTimeout(300)
  const touchKeyboardOpen = await selectState(page)
  log(`INFO C touch: keyboard Enter open ${j(touchKeyboardOpen)}`)
  await page.keyboard.press("r")
  await page.waitForTimeout(80)
  const afterR = await selectState(page)
  log(`INFO C touch: after typing "r" ${j(afterR)}`)
  await page.keyboard.press("e")
  await page.waitForTimeout(200)
  const afterRe = await selectState(page)
  log(`INFO C touch: after typing "re" ${j(afterRe)}`)
  record(
    "C typeahead \"re\" highlights an item starting with re",
    (afterRe.activeDescendantText ?? "").toLowerCase().startsWith("re") ||
      afterRe.highlighted.some((h) => (h.text ?? "").toLowerCase().startsWith("re")),
    j({ activeDescendantText: afterRe.activeDescendantText, highlighted: afterRe.highlighted.map((h) => h.text) })
  )
  await page.keyboard.press("Enter")
  await page.waitForTimeout(300)
  const afterEnter = await selectState(page)
  const touchKeyboardFocus = await activeInfo(page)
  log(`INFO C touch: after Enter ${j(afterEnter)}`)
  log(`INFO C touch: focus after Enter ${j(touchKeyboardFocus)}`)
  record("C Enter commits the highlighted item", afterEnter.value != null && afterEnter.value !== "", `#c-value=${j(afterEnter.value)}`)
  record("C list closed after Enter", afterEnter.open === false && afterEnter.contentVisible === false, `aria-expanded=${afterEnter.triggerExpanded} visible=${afterEnter.contentVisible}`)
  record(
    "C focus after Enter lands on the trigger",
    touchKeyboardFocus.id === "c-trigger",
    `${touchKeyboardFocus.tag}#${touchKeyboardFocus.id}`
  )
  const touchReasons = await page.evaluate(() => window.__reasons.splice(0, window.__reasons.length))
  log(`INFO C touch: onValueChange/onOpenChange reasons ${j(touchReasons)}`)

  await ctx.close()

  // --- same keyboard run, touch-free desktop context ---
  const ctx2 = await browser.newContext({ viewport: { width: 800, height: 600 } })
  const page2 = await ctx2.newPage()
  attachConsole(page2, "C-desktop")
  await page2.goto(`${BASE}/?probe=c`)
  await page2.waitForSelector("#c-trigger")
  const desktopInitial = await selectState(page2)
  log(`INFO C desktop: initial ${j(desktopInitial)}`)
  await page2.focus("#c-trigger")
  await page2.keyboard.press("Enter")
  await page2.waitForTimeout(300)
  const desktopOpen = await selectState(page2)
  log(`INFO C desktop: keyboard Enter open ${j(desktopOpen)}`)
  await page2.keyboard.press("r")
  await page2.waitForTimeout(80)
  const desktopR = await selectState(page2)
  log(`INFO C desktop: after typing "r" ${j(desktopR)}`)
  await page2.keyboard.press("e")
  await page2.waitForTimeout(250)
  const desktopRe = await selectState(page2)
  log(`INFO C desktop: after typing "re" ${j(desktopRe)}`)
  record(
    "C desktop typeahead \"re\" highlights an item starting with re",
    (desktopRe.activeDescendantText ?? "").toLowerCase().startsWith("re") ||
      desktopRe.highlighted.some((h) => (h.text ?? "").toLowerCase().startsWith("re")),
    j({ activeDescendantText: desktopRe.activeDescendantText, highlighted: desktopRe.highlighted.map((h) => h.text) })
  )
  await page2.keyboard.press("Enter")
  await page2.waitForTimeout(250)
  const desktopEnter = await selectState(page2)
  const desktopFocus = await activeInfo(page2)
  log(`INFO C desktop: after Enter ${j(desktopEnter)}`)
  log(`INFO C desktop: focus after Enter ${j(desktopFocus)}`)
  record("C desktop Enter commits the highlighted item", desktopEnter.value != null && desktopEnter.value !== "", `#c-value=${j(desktopEnter.value)}`)
  record("C desktop focus returns to the trigger after Enter", desktopFocus.id === "c-trigger", `${desktopFocus.tag}#${desktopFocus.id}`)

  await ctx2.close()
  return {}
}

/* ================================================================== */
/* Probe D: Tree and Calendar API fit                                  */
/* ================================================================== */

const coreDist = join(HERE, "node_modules/@ui-sdk/core/dist")
const reactDist = join(HERE, "node_modules/@ui-sdk/react/dist")

function readText(path) {
  try {
    return readFileSync(path, "utf8")
  } catch {
    return ""
  }
}

async function probeD(browser) {
  // Option typings live in @ui-sdk/core; the React package re-exports them and
  // only repeats the destructured parameter list.
  const src = {
    treeReact: readText(join(reactDist, "tree.d.ts")),
    treeCore: readText(join(coreDist, "components/tree/tree.d.ts")),
    treeGeneric: readText(join(coreDist, "components/tree/tree-generic.d.ts")),
    calendarReact: readText(join(reactDist, "calendar.d.ts")),
    calendarCore: readText(join(coreDist, "components/calendar/calendar.d.ts")),
    calendarModel: readText(join(coreDist, "components/calendar/calendar-model.d.ts")),
    plainDate: readText(join(coreDist, "foundation/date/plain-date.d.ts")),
    popoverReact: readText(join(reactDist, "popover.d.ts")),
    selectReact: readText(join(reactDist, "select.d.ts")),
  }

  const has = (key, needle, name) => {
    const found = src[key].includes(needle)
    record(name, found, found ? `in ${key}` : `missing from ${key}: ${needle}`)
    return found
  }

  // --- Tree .d.ts ---
  has("treeReact", "expanded, defaultExpanded, onExpandedChange", "D Tree component accepts expanded/defaultExpanded/onExpandedChange props")
  has("treeReact", "value, defaultValue, onValueChange", "D Tree component accepts value/defaultValue/onValueChange props")
  has("treeCore", "expanded?: string[];", "D TreeOptions has expanded?: string[]")
  has("treeCore", "onExpandedChange?: (expanded: string[], details: ChangeDetails<TreeExpandedChangeReason>) => void;", "D TreeOptions has onExpandedChange?: (expanded: string[], details)")
  has("treeCore", "value?: TreeValue<Mode>;", "D TreeOptions has value?: TreeValue<Mode>")
  has("treeCore", "onValueChange?: (value: TreeValue<Mode>, details: ChangeDetails<TreeValueChangeReason>) => void;", "D TreeOptions has onValueChange?: (value: TreeValue<Mode>, details)")
  has("treeCore", 'type TreeValue<Mode extends TreeMode = "single"> = Mode extends "multiple" ? string[] : string | null;', "D TreeValue is string-only, for every mode")
  has("treeCore", "value: string;", "D TreeItemProps.value is `string`")
  has("treeCore", "disabled?: boolean;", "D TreeItemProps has disabled?: boolean")
  has("treeCore", 'type TreeMode = "none" | "single" | "multiple";', "D TreeMode is none|single|multiple")
  has("treeReact", 'type TreeProps<Mode extends TreeMode = "single">', "D TreeProps generic parameter is TreeMode, not the id type")
  has("treeGeneric", "T: string;", "D tree generic parameter T is string (the mode), not the item id")
  has("treeReact", "{ value, branch, disabled, label, children, ...props }", "D TreeItem takes value/branch/disabled/label/children")

  // --- Calendar .d.ts ---
  has("calendarCore", "month?: ISOMonth;", "D CalendarOptions has month?: ISOMonth")
  has("calendarCore", "defaultMonth?: ISOMonth;", "D CalendarOptions has defaultMonth?: ISOMonth")
  has("calendarCore", "onMonthChange?: (month: ISOMonth, details: ChangeDetails<CalendarMonthChangeReason>) => void;", "D CalendarOptions has onMonthChange?: (month: ISOMonth, details)")
  has("calendarCore", "value?: CalendarValue;", "D CalendarOptions has value?: CalendarValue")
  has("calendarModel", "type ISOMonth = string;", "D ISOMonth is a string")
  has("plainDate", "type ISODate = string;", "D ISODate is a string")
  has("calendarCore", 'weekdayFormat?: "narrow" | "short" | "long" | "two-letter";', "D weekdayFormat union")
  has("calendarCore", 'monthFormat?: "narrow" | "short" | "long";', "D monthFormat union")
  has("calendarCore", "weekStartsOn?: number;", "D weekStartsOn?: number")
  has("calendarCore", "locale?: string;", "D locale?: string")
  has("calendarCore", "timeZone?: string;", "D timeZone?: string")
  has("calendarCore", "months?: number;", "D months?: number")
  has("calendarCore", 'pageBy?: "month" | "page";', "D pageBy?: month|page")

  const calendarModelJs = readText(join(coreDist, "components/calendar/calendar-model.js"))
  const calendarApiJs = readText(join(coreDist, "components/calendar/calendar-api.js"))
  const calendarJs = readText(join(coreDist, "components/calendar/calendar.js"))
  const calendarImpl = calendarJs + calendarApiJs + calendarModelJs
  record(
    "D calendar implementation is built on @ui-sdk/core's foundation/date helpers",
    calendarJs.includes("foundation/date") || calendarApiJs.includes("foundation/date") || calendarModelJs.includes("foundation/date"),
    `calendar.js:${calendarJs.includes("foundation/date")} calendar-api.js:${calendarApiJs.includes("foundation/date")} calendar-model.js:${calendarModelJs.includes("foundation/date")}`
  )
  const dateFormat = readText(join(coreDist, "foundation/date/format.js"))
  const week = readText(join(coreDist, "foundation/date/week.js"))
  log(`INFO D Intl usage in foundation/date/format.js: ${[...dateFormat.matchAll(/Intl\.[A-Za-z]+/g)].map((m) => m[0]).join(", ")}`)
  log(`INFO D Intl usage in foundation/date/week.js: ${[...week.matchAll(/Intl\.[A-Za-z]+/g)].map((m) => m[0]).join(", ")}`)
  record("D Intl.DateTimeFormat used by the calendar's date formatting", /Intl\.DateTimeFormat/.test(dateFormat) || /Intl\.DateTimeFormat/.test(week), `format.js:${/Intl\.DateTimeFormat/.test(dateFormat)} week.js:${/Intl\.DateTimeFormat/.test(week)}`)
  record("D Intl.Locale used for week start", /Intl\.Locale/.test(week), `${/Intl\.Locale/.test(week)}`)
  log(`INFO D calendar dist has no direct Intl call: ${!/Intl\./.test(calendarImpl)}`)

  // --- mount Tree and Calendar ---
  const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } })
  attachConsole(page, "D")
  await page.goto(`${BASE}/?probe=d`)
  await page.waitForSelector("#d-tree")
  await page.waitForTimeout(200)

  const tree = await page.evaluate(() => {
    const root = document.getElementById("d-tree")
    const rows = [...root.querySelectorAll('[role="treeitem"]')]
    const attrs = (el) => Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]))
    return {
      rootAttrs: attrs(root),
      rootHtml: root.outerHTML.slice(0, 900),
      rowCount: rows.length,
      rows: rows.map((r) => ({
        text: r.textContent?.trim().slice(0, 30),
        attrs: attrs(r),
      })),
      groups: [...root.querySelectorAll('[role="group"]')].map((g) => attrs(g)),
      groupCount: root.querySelectorAll('[role="group"]').length,
      ariaLevels: rows.map((r) => r.getAttribute("aria-level")),
      tabindexes: rows.map((r) => r.getAttribute("tabindex")),
    }
  })
  log(`INFO D tree root attrs ${j(tree.rootAttrs)}`)
  log(`INFO D tree rows (${tree.rowCount}): ${j(tree.rows)}`)
  log(`INFO D tree groups (${tree.groupCount}): ${j(tree.groups)}`)
  record("D Tree root has role=tree", tree.rootAttrs.role === "tree", tree.rootAttrs.role)
  record("D Tree items have role=treeitem", tree.rows.length > 0 && tree.rows.every((r) => r.attrs.role === "treeitem"), `rows=${tree.rowCount}`)
  record("D branch item exposes aria-expanded", tree.rows.some((r) => r.attrs["aria-expanded"] === "true"), j(tree.rows.map((r) => r.attrs["aria-expanded"])))
  record("D selection exposes aria-selected", tree.rows.some((r) => r.attrs["aria-selected"] === "true"), j(tree.rows.map((r) => r.attrs["aria-selected"])))
  record("D disabled item exposes aria-disabled", tree.rows.some((r) => r.attrs["aria-disabled"] === "true"), j(tree.rows.map((r) => [r.text, r.attrs["aria-disabled"]])))
  record("D aria-level is set on items", tree.ariaLevels.every((v) => v !== null), j(tree.ariaLevels))
  record("D exactly one row has tabindex=0 (single tab stop)", tree.tabindexes.filter((t) => t === "0").length === 1, j(tree.tabindexes))

  // Controlled expansion: collapse the branch by pressing its indicator.
  const expandedBefore = await page.textContent("#d-tree-expanded")
  const indicator = page.locator('[data-slot="tree-indicator"]').first()
  await indicator.click()
  await page.waitForTimeout(200)
  const expandedAfter = await page.textContent("#d-tree-expanded")
  const reasonsAfterCollapse = await page.evaluate(() => window.__reasons.splice(0, window.__reasons.length))
  log(`INFO D controlled expanded: before=${j(expandedBefore)} after=${j(expandedAfter)} reasons=${j(reasonsAfterCollapse)}`)
  record("D controlled expanded prop drives the tree (collapse)", expandedBefore !== expandedAfter, `${j(expandedBefore)} -> ${j(expandedAfter)}`)
  record("D onExpandedChange reports a reason", reasonsAfterCollapse.some((r) => r.reason === "trigger-press" || r.reason === "item-press"), j(reasonsAfterCollapse))

  await page.locator('[data-slot="tree-indicator"]').first().click()
  await page.waitForTimeout(200)
  const expandedAgain = await page.textContent("#d-tree-expanded")
  log(`INFO D controlled expanded after re-expand: ${j(expandedAgain)}`)
  record("D controlled expanded prop lets a branch re-expand", expandedAgain?.includes("src") === true, j(expandedAgain))

  // Controlled selection.
  const leaf = page.locator('[role="treeitem"]', { hasText: "README.md" }).first()
  await leaf.click()
  await page.waitForTimeout(200)
  const selected = await page.textContent("#d-tree-value")
  const selReasons = await page.evaluate(() => window.__reasons.splice(0, window.__reasons.length))
  log(`INFO D controlled selection after clicking README.md: ${j(selected)} reasons=${j(selReasons)}`)
  record("D controlled value prop drives selection", selected === "README.md", j(selected))

  const calendar = await page.evaluate(() => {
    const root = document.getElementById("d-calendar")
    const attrs = (el) => Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]))
    const heading = root.querySelector('[data-slot="calendar-heading"]')
    return {
      rootAttrs: attrs(root),
      headingText: heading?.textContent?.trim() ?? null,
      tables: root.querySelectorAll("table").length,
      grids: root.querySelectorAll('[role="grid"]').length,
      rows: root.querySelectorAll('[role="row"]').length,
      gridcells: root.querySelectorAll('[role="gridcell"]').length,
      columnHeaders: [...root.querySelectorAll('[role="columnheader"]')].map((el) => el.textContent?.trim()),
      selectedCells: [...root.querySelectorAll('[aria-selected="true"]')].map((el) => ({ text: el.textContent?.trim(), attrs: attrs(el) })),
      dayAttrs: [...root.querySelectorAll('[data-slot="calendar-day"]')].slice(0, 3).map((el) => attrs(el)),
      bareHtml: document.getElementById("d-calendar-bare")?.outerHTML.slice(0, 1200) ?? null,
    }
  })
  log(`INFO D calendar root attrs ${j(calendar.rootAttrs)}`)
  log(`INFO D calendar heading ${j(calendar.headingText)} tables=${calendar.tables} role=grid=${calendar.grids} role=row=${calendar.rows} role=gridcell=${calendar.gridcells}`)
  log(`INFO D calendar columnheaders ${j(calendar.columnHeaders)}`)
  log(`INFO D calendar selected cells ${j(calendar.selectedCells)}`)
  log(`INFO D calendar day attrs ${j(calendar.dayAttrs)}`)
  record("D Calendar heading renders the month", calendar.headingText?.includes("October 2026") === true, j(calendar.headingText))
  record("D Calendar renders a table grid with gridcells", calendar.gridcells > 27 && calendar.tables >= 1, `tables=${calendar.tables} gridcells=${calendar.gridcells}`)
  record("D Calendar weekday column headers are localized", calendar.columnHeaders.length === 7, j(calendar.columnHeaders))
  record("D Calendar marks the selected day with aria-selected", calendar.selectedCells.length === 1, j(calendar.selectedCells))

  // Controlled month.
  const monthBefore = await page.textContent("#d-calendar-month")
  await page.locator('[data-slot="calendar-next"]').first().click()
  await page.waitForTimeout(250)
  const monthAfter = await page.textContent("#d-calendar-month")
  const headingAfter = await page.textContent('[data-slot="calendar-heading"]')
  const monthReasons = await page.evaluate(() => window.__reasons.splice(0, window.__reasons.length))
  log(`INFO D controlled month: before=${j(monthBefore)} after=${j(monthAfter)} heading=${j(headingAfter)} reasons=${j(monthReasons)}`)
  record("D controlled month prop drives the calendar", monthAfter === "2026-11", `${j(monthBefore)} -> ${j(monthAfter)}`)

  // Controlled value via a day press.
  await page.locator('[data-slot="calendar-next"]').first().click()
  await page.waitForTimeout(200)
  const dayBefore = await page.textContent("#d-calendar-value")
  const day = page.locator('[data-slot="calendar-day"]').nth(16)
  await day.click()
  await page.waitForTimeout(250)
  const dayAfter = await page.textContent("#d-calendar-value")
  const dayReasons = await page.evaluate(() => window.__reasons.splice(0, window.__reasons.length))
  log(`INFO D controlled date: before=${j(dayBefore)} after=${j(dayAfter)} reasons=${j(dayReasons)}`)
  record("D controlled value receives an ISO date string", /^\d{4}-\d{2}-\d{2}$/.test(dayAfter ?? ""), `${j(dayBefore)} -> ${j(dayAfter)}`)
  record("D onValueChange reason is item-press", dayReasons.some((r) => r.reason === "item-press"), j(dayReasons.map((r) => r.reason)))
  log(`INFO D bare Calendar (no children) outerHTML: ${calendar.bareHtml}`)

  await page.close()
  return {}
}

/* ================================================================== */

const browser = await chromium.launch(launchArgs)
const errors = []
try {
  await probeA(browser)
} catch (err) {
  errors.push(`Probe A threw: ${err?.stack ?? err}`)
  record("A probe completed", false, String(err))
}
try {
  await probeA2(browser)
} catch (err) {
  errors.push(`Probe A2 threw: ${err?.stack ?? err}`)
  record("A2 probe completed", false, String(err))
}
try {
  await probeB(browser)
} catch (err) {
  errors.push(`Probe B threw: ${err?.stack ?? err}`)
  record("B probe completed", false, String(err))
}
try {
  await probeC(browser)
} catch (err) {
  errors.push(`Probe C threw: ${err?.stack ?? err}`)
  record("C probe completed", false, String(err))
}
try {
  await probeD(browser)
} catch (err) {
  errors.push(`Probe D threw: ${err?.stack ?? err}`)
  record("D probe completed", false, String(err))
}
await browser.close()

log("")
if (consoleLog.length === 0) {
  log("CONSOLE: (no messages)")
} else {
  log(`CONSOLE: ${consoleLog.length} message(s)`)
  for (const m of consoleLog) log(`  [${m.probe}][${m.type}] ${m.text}`)
}
for (const e of errors) log(`ERROR ${e}`)

log("")
log(`SUMMARY: ${total} assertions, ${passed} passed, ${failed} failed`)
if (failed > 0) {
  log("FAILED ASSERTIONS:")
  for (const f of failures) log(`  - ${f}`)
  process.exitCode = 1
}
