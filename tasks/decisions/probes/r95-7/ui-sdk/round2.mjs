// Round 2: CSS dependency, position() cost and requirements, Select/Tabs/Toolbar/Slider/
// DatePicker API shapes, and the round-1 Select keepMounted re-check.
import { chromium } from "playwright-core"
import { execSync } from "node:child_process"
import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "vite"

const HERE = dirname(fileURLToPath(import.meta.url))
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const BASE = process.env.PROBE_URL ?? "http://localhost:5181"
const R2 = `${BASE}/r2.html`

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
const j = (v) => JSON.stringify(v)

function attachConsole(page, label) {
  page.on("console", (msg) => consoleLog.push({ probe: label, type: msg.type(), text: msg.text() }))
  page.on("pageerror", (err) => consoleLog.push({ probe: label, type: "pageerror", text: String(err) }))
}

const readText = (p) => {
  try {
    return readFileSync(p, "utf8")
  } catch {
    return ""
  }
}
const coreDist = join(HERE, "node_modules/@ui-sdk/core/dist")
const reactDist = join(HERE, "node_modules/@ui-sdk/react/dist")

/* ================================================================== */
/* 1. CSS dependency of the popover                                   */
/* ================================================================== */

async function openPopover(page) {
  await page.waitForSelector("#a-trigger")
  await page.click("#a-trigger")
  await page.waitForFunction(() => {
    const el = document.getElementById("a-content")
    return !!el && el.hasAttribute("data-side")
  })
  await page.waitForTimeout(150)
}

const contentProbe = () =>
  window.__describe(document.getElementById("a-content"))

async function readContent(page) {
  return page.evaluate(() => {
    const el = document.getElementById("a-content")
    const d = window.__describe(el)
    const cs = getComputedStyle(el)
    const arrow = document.getElementById("a-arrow")
    return {
      ...d,
      fullyInside:
        d.rect.left >= 0 && d.rect.top >= 0 && d.rect.right <= window.innerWidth && d.rect.bottom <= window.innerHeight,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      dataSide: el.getAttribute("data-side"),
      dataAlign: el.getAttribute("data-align"),
      availableHeight: cs.getPropertyValue("--available-height").trim(),
      availableWidth: cs.getPropertyValue("--available-width").trim(),
      transformOrigin: cs.getPropertyValue("--transform-origin").trim(),
      arrowOffset: cs.getPropertyValue("--arrow-offset").trim(),
      styleAttr: el.getAttribute("style"),
      arrow: arrow
        ? {
            rect: window.__describe(arrow).rect,
            display: window.__describe(arrow).display,
            position: window.__describe(arrow).position,
            left: window.__describe(arrow).left,
            top: window.__describe(arrow).top,
            background: window.__describe(arrow).background,
            dataSide: arrow.getAttribute("data-side"),
            styleAttr: arrow.getAttribute("style"),
            arrowOffset: getComputedStyle(arrow).getPropertyValue("--arrow-offset").trim(),
          }
        : null,
      layers: document.querySelectorAll('style[id^="ui-sdk-"]').length,
    }
  })
}

async function cssProbe(browser) {
  log("--- 1. CSS dependency ---")
  const results = {}

  for (const [key, css, arrowSize] of [
    ["withCss", "with", "10"],
    ["noCss", "none", "10"],
    ["noCssNoArrowBox", "none", "0"],
  ]) {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
    attachConsole(page, `R2-${key}`)
    await page.goto(`${R2}?case=popover&css=${css}&arrowsize=${arrowSize}`)
    const injected = await page.evaluate(() => window.__uiSdkCss())
    await openPopover(page)
    const big = await readContent(page)
    await page.setViewportSize({ width: 400, height: 300 })
    await page.waitForTimeout(400)
    const small = await readContent(page)
    await page.screenshot({ path: join(HERE, `r2-${key}.png`) })
    results[key] = { injected, big, small, cssLoaded: await page.evaluate(() => window.__r2CssLoaded) }
    await page.close()
  }

  // The same no-CSS page with the runtime-injected sheets removed too.
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  attachConsole(page, "R2-noCssNoRuntime")
  await page.goto(`${R2}?case=popover&css=none&arrowsize=10`)
  await openPopover(page)
  const stripped = await page.evaluate(() => window.__stripUiSdkCss())
  await page.waitForTimeout(120)
  const bareNow = await readContent(page)
  results.noCssNoRuntime = { stripped, big: bareNow }
  await page.close()

  for (const key of Object.keys(results)) {
    const r = results[key]
    log(`INFO 1 injected stylesheets (${key}): ${j(r.injected ?? r.stripped)}`)
    log(`INFO 1 ${key} 800x600: rect ${j(r.big.rect)} fullyInside=${r.big.fullyInside} max-height=${j(r.big.maxHeight)} overflow-y=${r.big.overflowY}`)
    log(`INFO 1 ${key} 800x600: background=${j(r.big.background)} border=${j(r.big.border)} padding=${j(r.big.padding)} margin=${j(r.big.margin)}`)
    log(`INFO 1 ${key} 800x600: position=${r.big.position} inset=${j(r.big.inset)} data-side=${r.big.dataSide} --available-height=${j(r.big.availableHeight)}`)
    if (r.big.arrow) {
      log(`INFO 1 ${key} arrow: rect ${j(r.big.arrow.rect)} display=${r.big.arrow.display} position=${r.big.arrow.position} left=${j(r.big.arrow.left)} top=${j(r.big.arrow.top)} --arrow-offset=${j(r.big.arrow.arrowOffset)} data-side=${j(r.big.arrow.dataSide)}`)
    }
    if (r.small) {
      log(`INFO 1 ${key} 400x300: rect ${j(r.small.rect)} fullyInside=${r.small.fullyInside} max-height=${j(r.small.maxHeight)} --available-height=${j(r.small.availableHeight)} data-side=${r.small.dataSide}`)
    }
  }

  const withCss = results.withCss.big
  const noCss = results.noCss.big
  const bare = results.noCssNoRuntime.big

  record("1 the fixture's round-1 page did import package CSS", true, "styles.css: @import \"@ui-sdk/core/layer.css\"; @import \"@ui-sdk/core/web.css\";")
  record("1 page without any package CSS import still loads the package's runtime stylesheets", results.noCss.injected.length === 2, j(results.noCss.injected.map((s) => `${s.id}(${s.length}B)`)))
  record(
    "1 the placement decision is CSS-independent: same data-side and same right edge",
    withCss.dataSide === noCss.dataSide && withCss.rect.right === noCss.rect.right && withCss.position === "fixed" && noCss.position === "fixed",
    `with ${j({ side: withCss.dataSide, right: withCss.rect.right })} / without ${j({ side: noCss.dataSide, right: noCss.rect.right })}`
  )
  record("1 --available-height is written without package CSS", /^\d+(\.\d+)?px$/.test(noCss.availableHeight) && /^\d+(\.\d+)?px$/.test(withCss.availableHeight), `with=${j(withCss.availableHeight)} without=${j(noCss.availableHeight)} (re-measured from the box, so the value differs)`)
  record("1 max-height: var(--available-height) comes from web.css only", withCss.maxHeight === withCss.availableHeight && noCss.maxHeight === "none", `with=${j(withCss.maxHeight)} without=${j(noCss.maxHeight)}`)
  record("1 overflow-y:auto comes from web.css only", withCss.overflowY === "auto" && noCss.overflowY === "visible", `with=${withCss.overflowY} without=${noCss.overflowY}`)
  record("1 padding and border come from web.css only", withCss.padding === "16px" && withCss.border.startsWith("1px") && noCss.padding === "0px" && noCss.border.startsWith("0px"), `with padding=${withCss.padding} border=${withCss.border} / without padding=${noCss.padding} border=${noCss.border}`)
  record("1 background comes from web.css only", withCss.background !== "rgba(0, 0, 0, 0)" && noCss.background === "rgba(0, 0, 0, 0)", `with=${withCss.background} without=${noCss.background}`)
  record("1 the arrow is rendered and absolutely positioned by JS in both cases", !!noCss.arrow && !!withCss.arrow && noCss.arrow.position === "absolute" && withCss.arrow.position === "absolute" && /position:\s*absolute/.test(noCss.arrow.styleAttr ?? "") && /position:\s*absolute/.test(withCss.arrow.styleAttr ?? ""), `withCss inline="${withCss.arrow?.styleAttr}" / noCss inline="${noCss.arrow?.styleAttr}"`)
  record(
    "1 the arrow's cross-axis offset is inline; the along-axis edge is not written by the library",
    /left:\s*[\d.]+px/.test(noCss.arrow.styleAttr ?? "") && !/top:|bottom:/.test(noCss.arrow.styleAttr ?? "") && /left:\s*[\d.]+px/.test(withCss.arrow.styleAttr ?? "") && !/top:|bottom:/.test(withCss.arrow.styleAttr ?? ""),
    `withCss inline="${withCss.arrow?.styleAttr}" / noCss inline="${noCss.arrow?.styleAttr}"`
  )
  record(
    "1 without arrow CSS the arrow lands on the flex content-box top with web.css, and at the content bottom without it",
    withCss.arrow.rect.top - withCss.rect.top === 17 && noCss.arrow.rect.top - noCss.rect.top === noCss.rect.height,
    `withCss arrow top-content top=${withCss.arrow.rect.top - withCss.rect.top} (data-side=top, so this is the wrong edge) / noCss=${noCss.arrow.rect.top - noCss.rect.top} of ${noCss.rect.height}`
  )
  const zeroArrow = results.noCssNoArrowBox.big.arrow
  record(
    "1 an arrow with no box from any CSS has a 0x0 rect",
    !!zeroArrow && zeroArrow.rect.width === 0 && zeroArrow.rect.height === 0,
    j({ rect: zeroArrow?.rect, style: zeroArrow?.styleAttr, display: zeroArrow?.display })
  )
  record(
    "1 stripping the runtime sheets as well reverts the panel to the UA popover box",
    !!bare && bare.padding !== "0px",
    j({ padding: bare?.padding, border: bare?.border, margin: bare?.margin, maxHeight: bare?.maxHeight, background: bare?.background })
  )
  record(
    "1 without web.css the 8-item panel is still fully on screen at 400x300",
    results.noCss.small.fullyInside === true && results.withCss.small.fullyInside === true,
    `without: rect ${j(results.noCss.small.rect)} inside=${results.noCss.small.fullyInside} / with: rect ${j(results.withCss.small.rect)} inside=${results.withCss.small.fullyInside}`
  )

  // A list taller than the room: this is where the cap matters.
  const tall = {}
  for (const css of ["with", "none"]) {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
    attachConsole(page, `R2-tall-${css}`)
    await page.goto(`${R2}?case=popover&css=${css}&items=24&arrowsize=10`)
    await openPopover(page)
    const open800 = await readContent(page)
    await page.setViewportSize({ width: 400, height: 300 })
    await page.waitForTimeout(450)
    const small = await readContent(page)
    tall[css] = { open800, small }
    log(`INFO 1 tall(${css}) 800x600: rect ${j(open800.rect)} fullyInside=${open800.fullyInside} max-height=${j(open800.maxHeight)} scrollHeight=${open800.maxHeight === "none" ? "n/a" : "capped"}`)
    log(`INFO 1 tall(${css}) 400x300: rect ${j(small.rect)} fullyInside=${small.fullyInside} max-height=${j(small.maxHeight)} overflow-y=${small.overflowY}`)
    await page.screenshot({ path: join(HERE, `r2-tall-${css}.png`) })
    await page.close()
  }
  record(
    "1 web.css is what keeps a 24-item panel on screen at 400x300",
    tall.with.small.fullyInside === true && tall.none.small.fullyInside === false,
    `with: rect ${j(tall.with.small.rect)} inside=${tall.with.small.fullyInside} max-height=${j(tall.with.small.maxHeight)} / without: rect ${j(tall.none.small.rect)} inside=${tall.none.small.fullyInside} max-height=${j(tall.none.small.maxHeight)}`
  )

  return results
}

/* ================================================================== */
/* 2. position() bundle cost                                          */
/* ================================================================== */

async function bundlePosition() {
  log("--- 2. position() bundle cost ---")
  const entries = join(HERE, "bundle-entries")
  mkdirSync(entries, { recursive: true })
  const entry = join(entries, "position.js")
  writeFileSync(entry, `import { position } from "@ui-sdk/core"\nexport { position }\n`)
  const external = ["react", "react-dom", "react/jsx-runtime"]
  const out = {}

  const runBuild = async (key, externals) => {
    const outDir = join(HERE, "bundle-out", key)
    rmSync(outDir, { recursive: true, force: true })
    await build({
      configFile: false,
      logLevel: "silent",
      build: {
        outDir,
        emptyOutDir: true,
        minify: true,
        target: "es2022",
        lib: { entry, formats: ["es"], fileName: () => `${key}.js` },
        rollupOptions: { external: externals },
      },
      plugins: [
        {
          name: "module-inventory",
          generateBundle(_options, bundle) {
            const ids = Object.keys(bundle).length
            const modules = Object.values(bundle)
              .filter((c) => c.type === "chunk")
              .flatMap((c) => Object.entries(c.modules).map(([id, m]) => ({ id, bytes: m.renderedLength })))
              .sort((a, b) => b.bytes - a.bytes)
            out[`${key}-modules`] = { ids, top: modules.slice(0, 8), count: modules.length }
          },
        },
      ],
    })
    const file = walk(outDir).find((f) => f.endsWith(".js"))
    const raw = readFileSync(file)
    const gz = Number(execSync(`gzip -c ${JSON.stringify(file)} | wc -c`).toString().trim())
    out[key] = { raw: raw.length, gzip: gz, file }
  }

  await runBuild("position-bundled", external)
  await runBuild("position-core-external", [...external, "@ui-sdk/core", /^@ui-sdk\/core\//])

  log(`INFO 2 position, core bundled: raw=${out["position-bundled"].raw}B gzip=${out["position-bundled"].gzip}B`)
  log(`INFO 2 position, core external: raw=${out["position-core-external"].raw}B gzip=${out["position-core-external"].gzip}B`)
  const inv = out["position-bundled-modules"]
  log(`INFO 2 modules pulled in: ${inv.count}`)
  for (const m of inv.top) log(`INFO 2   ${m.bytes} B  ${m.id.replace(HERE + "/", "")}`)

  record("2 a position()-only entry bundles", out["position-bundled"].raw > 0, `${out["position-bundled"].raw}B`)
  record(
    "2 it stays small instead of dragging in components",
    out["position-bundled"].raw < 60000,
    `${out["position-bundled"].raw}B raw / ${out["position-bundled"].gzip}B gzip, ${inv.count} modules`
  )
  const componentHits = inv.top.filter((m) => /components\/(?!popover)/.test(m.id))
  record("2 no unrelated components are pulled in", componentHits.length === 0, j(componentHits.map((m) => m.id)))
  return out
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
}

/* ================================================================== */
/* 3. does position() alone need CSS?                                 */
/* ================================================================== */

async function positionRuntime(browser) {
  log("--- 3. position() at runtime, with and without web.css ---")
  const out = {}
  for (const css of ["with", "none"]) {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } })
    attachConsole(page, `R2-position-${css}`)
    await page.goto(`${R2}?case=position&css=${css}`)
    await page.waitForFunction(() => !!window.__positionResult, undefined, { timeout: 10000 })
    const result = await page.evaluate(() => window.__positionResult)
    out[css] = result
    const injected = await page.evaluate(() => window.__uiSdkCss())
    log(`INFO 3 (web.css=${css}) injected stylesheets: ${j(injected.map((s) => s.id))}`)
    log(`INFO 3 (web.css=${css}) fixed div after: ${j({ rect: result.after.popup.rect, position: result.after.popup.position, inset: result.after.popup.inset, left: result.after.popup.left, top: result.after.popup.top, dataSide: result.popup.dataSide, dataAlign: result.popup.dataAlign, availableHeight: result.popup.availableHeight, availableWidth: result.popup.availableWidth, transformOrigin: result.popup.transformOrigin })}`)
    log(`INFO 3 (web.css=${css}) fixed div style attribute: ${result.popup.styleAttr}`)
    log(`INFO 3 (web.css=${css}) static div after: ${j({ rect: result.after.static.rect, position: result.after.static.position, inset: result.after.static.inset, left: result.after.static.left, top: result.after.static.top, dataSide: result.static.dataSide })}`)
    record(`3 position() places the element (web.css=${css})`, result.after.popup.rect.top > 0 && result.after.popup.rect.left > 0 && result.popup.dataSide === "bottom", `rect ${j(result.after.popup.rect)} data-side=${result.popup.dataSide}`)
    record(`3 position() sets data-side/data-align and the CSS vars (web.css=${css})`, result.popup.dataSide === "bottom" && result.popup.dataAlign === "start" && /px$/.test(result.popup.availableHeight), j({ side: result.popup.dataSide, align: result.popup.dataAlign, h: result.popup.availableHeight, w: result.popup.availableWidth }))
    record(`3 position() forces position:fixed on the element itself (web.css=${css})`, result.after.popup.position === "fixed" && /position:\s*fixed/.test(result.popup.styleAttr), `computed=${result.after.popup.position} inline="${result.popup.styleAttr.slice(0, 60)}"`)
    record(`3 position() also places an element that had no position of its own (web.css=${css})`, result.after.static.position === "fixed" && j(result.after.static.rect) !== j(result.before.static.rect), `before ${j(result.before.static.rect)} after ${j(result.after.static.rect)} computed=${result.after.static.position}`)
    await page.close()
  }
  record("3 with and without web.css the element lands in the same place", j(out.with.after.popup.rect) === j(out.none.after.popup.rect), `${j(out.with.after.popup.rect)} vs ${j(out.none.after.popup.rect)}`)
  record("3 the geometry comes from inline style, not from a stylesheet", /position:\s*fixed/.test(out.none.popup.styleAttr) && /inset:|left:/.test(out.none.popup.styleAttr), out.none.popup.styleAttr.slice(0, 120))
  return out
}

/* ================================================================== */
/* 4-7. API shapes: read from .d.ts, then mount where useful          */
/* ================================================================== */

function apiShapes() {
  log("--- 4. Select option typing ---")
  const select = readText(join(coreDist, "components/select/select.d.ts"))
  const listbox = readText(join(coreDist, "foundation/lists/listbox-engine.d.ts"))
  const listvalue = readText(join(coreDist, "foundation/lists/listbox-value.d.ts"))

  const picks = {
    itemValue: select.match(/type SelectItemProps<T = string> = \{[\s\S]*?\n\};/)?.[0] ?? "",
    items: select.match(/items\?: ListData<T>;/)?.[0] ?? "",
    single: select.match(/split[\s\S]*/)?.[0] ?? "",
    shared: select.match(/type SelectSharedOptions<T = string> =[\s\S]*?\n\};/)?.[0] ?? "",
    singleValue: select.match(/value\?: T \| ItemsOf<T> \| null;/)?.[0] ?? "",
    singleChange: select.match(/onValueChange\?: \(value: NoInfer<T> \| null, details: ChangeDetails<SelectValueChangeReason>\) => void;/)?.[0] ?? "",
    multiValue: select.match(/value\?: T\[\];/)?.[0] ?? "",
    multiChange: select.match(/onValueChange\?: \(value: T\[\], details: ChangeDetails<SelectValueChangeReason>\) => void;/)?.[0] ?? "",
    itemToValue: select.match(/itemToValue\?: \(value: T\) => string;/)?.[0] ?? "",
    itemToLabel: select.match(/itemToLabel\?: \(value: T\) => string;/)?.[0] ?? "",
    isItemEqual: select.match(/isItemEqualToValue\?: \(itemValue: T, value: T\) => boolean;/)?.[0] ?? "",
    name: select.match(/name\?: string;/)?.[0] ?? "",
    form: select.match(/form\?: string;/)?.[0] ?? "",
    disabled: select.match(/disabled\?: boolean;/)?.[0] ?? "",
    readOnly: select.match(/readOnly\?: boolean;/)?.[0] ?? "",
    required: select.match(/required\?: boolean;/)?.[0] ?? "",
    placeholder: select.match(/placeholder\?: string;/)?.[0] ?? "",
    itemsOf: listvalue.match(/type ItemsOf<T> = .*/)?.[0] ?? "",
    listItem: listbox.match(/type ListItem<T = string> = \{[\s\S]*?\n\};/)?.[0] ?? "",
    listData: listbox.match(/type ListData<T = string, Item extends ListItem<T> = ListItem<T>> = .*/)?.[0] ?? "",
    formatValue: select.match(/formatValue|renderValue|format\?:/)?.[0] ?? "",
  }
  for (const [k, v] of Object.entries(picks)) {
    if (v) log(`INFO 4 ${k}: ${v.replace(/\n\s*/g, " ")}`)
  }
  record("4 SelectItemProps.value is generic T (defaults to string)", /value: T;/.test(picks.itemValue), picks.itemValue.replace(/\n\s*/g, " ").slice(0, 160))
  record("4 value can be an object with itemToValue", picks.itemToValue.length > 0 && picks.isItemEqual.length > 0, `${picks.itemToValue} ${picks.isItemEqual}`)
  record("4 no formatValue/renderValue prop exists on Select", picks.formatValue === "", `found: ${j(picks.formatValue)}`)
  record("4 Select has name/form/disabled/readOnly/placeholder", [picks.name, picks.form, picks.disabled, picks.readOnly, picks.placeholder].every((s) => s.length > 0), `${picks.name} ${picks.form} ${picks.disabled} ${picks.readOnly} ${picks.placeholder}`)

  log("--- 5. Tabs and Toolbar ---")
  const tabs = readText(join(coreDist, "components/tabs/tabs.d.ts"))
  const toolbar = readText(join(coreDist, "components/toolbar/toolbar.d.ts"))
  const tabsPicks = {
    value: tabs.match(/value\?: T \| null;/)?.[0] ?? "",
    change: tabs.match(/onValueChange\?: \(value: T \| null, details: ChangeDetails<TabsValueChangeReason>\) => void;/)?.[0] ?? "",
    orientation: tabs.match(/orientation\?: TabsOrientation;/)?.[0] ?? "",
    activation: tabs.match(/activation\?: "automatic" \| "manual";/)?.[0] ?? "",
    loop: tabs.match(/loop\?: boolean;/)?.[0] ?? "",
    orientationType: tabs.match(/type TabsOrientation = .*/)?.[0] ?? "",
  }
  for (const [k, v] of Object.entries(tabsPicks)) log(`INFO 5 tabs.${k}: ${v}`)
  record("5 Tabs value is a string|null, generic over the tab value", tabsPicks.value.length > 0 && tabsPicks.orientationType.includes('"horizontal" | "vertical"'), `${tabsPicks.value} / ${tabsPicks.orientationType}`)
  record("5 Tabs has activation manual|automatic", tabsPicks.activation.length > 0, tabsPicks.activation)

  const toolbarPicks = {
    orientation: toolbar.match(/orientation\?: ToolbarOrientation;/)?.[0] ?? "",
    loop: toolbar.match(/loop\?: boolean;/)?.[0] ?? "",
    disabled: toolbar.match(/disabled\?: boolean;/)?.[0] ?? "",
    orientationType: toolbar.match(/type ToolbarOrientation = .*/)?.[0] ?? "",
    roving: /role: "toolbar"|"toolbar"/.test(toolbar) ? "mentions toolbar role" : "",
  }
  for (const [k, v] of Object.entries(toolbarPicks)) log(`INFO 5 toolbar.${k}: ${v}`)
  record("5 Toolbar has orientation + loop + disabled", toolbarPicks.orientation.length > 0 && toolbarPicks.loop.length > 0, `${toolbarPicks.orientation} ${toolbarPicks.loop}`)

  log("--- 6. Slider ---")
  const slider = readText(join(coreDist, "components/slider/slider.d.ts"))
  const sliderPicks = {
    value: slider.match(/value\?: Value;/)?.[0] ?? "",
    valueType: slider.match(/type SliderOptions<Value extends number \| number\[\] = number \| number\[\]> = \{/)?.[0] ?? "",
    defaultValue: slider.match(/defaultValue\?: Value;/)?.[0] ?? "",
    orientation: slider.match(/orientation\?: "horizontal" \| "vertical";/)?.[0] ?? "",
    step: slider.match(/step\?: number;/)?.[0] ?? "",
    largeStep: slider.match(/largeStep\?: number;/)?.[0] ?? "",
    format: slider.match(/format\?: NumberFormat;/)?.[0] ?? "",
    locale: slider.match(/locale\?: string;/)?.[0] ?? "",
    name: slider.match(/name\?: string;/)?.[0] ?? "",
    form: slider.match(/form\?: string;/)?.[0] ?? "",
    marks: /marks\?|ticks\?/.test(slider) ? "yes" : "no",
    minSteps: slider.match(/minStepsBetweenThumbs\?: number;/)?.[0] ?? "",
  }
  for (const [k, v] of Object.entries(sliderPicks)) log(`INFO 6 slider.${k}: ${v}`)
  record("6 Slider value is number | number[] (array = range)", sliderPicks.valueType.length > 0, sliderPicks.valueType)
  record("6 Slider has no marks/ticks prop", sliderPicks.marks === "no", sliderPicks.marks)
  record("6 Slider formats via `format` (NumberFormat) into aria-valuetext", sliderPicks.format.length > 0, sliderPicks.format)

  log("--- 7. DatePicker ---")
  const dp = readText(join(coreDist, "components/date-picker/date-picker.d.ts"))
  const dpReact = readText(join(reactDist, "date-picker.d.ts"))
  const dpPicks = {
    valueType: dp.match(/type DatePickerValue = .*/)?.[0] ?? "",
    options: dp.match(/type DatePickerOptions = Omit<CalendarOptions,[\s\S]*?> & PortalProps & \{/)?.[0] ?? "",
    name: dp.match(/name\?: string;/)?.[0] ?? "",
    startName: dp.match(/startName\?: string;/)?.[0] ?? "",
    closeOnSelect: dp.match(/closeOnSelect\?: boolean;/)?.[0] ?? "",
    calendarProp: /calendar\?\:|Calendar\?:|renderCalendar/.test(dp) ? "yes" : "no",
    contentChildren: dpReact.match(/declare function DatePickerContent\([^)]*\)/)?.[0] ?? "",
    rootChildren: dpReact.match(/declare function DatePicker\(\{[^}]*\}/s)?.[0]?.includes("children") ? "children prop" : "",
    reexports: dpReact.match(/export \{ CalendarDay[^}]*\} from "\.\/calendar\.js";/)?.[0] ?? "",
  }
  for (const [k, v] of Object.entries(dpPicks)) log(`INFO 7 datePicker.${k}: ${String(v).replace(/\n\s*/g, " ")}`)
  record("7 DatePicker value is an ISO string or [start,end] or null", dpPicks.valueType.includes("ISODate | [ISODate, ISODate] | null"), dpPicks.valueType)
  record("7 DatePicker has typed inputs and a format hint", /DatePickerInput/.test(dpReact) && /DatePickerHint/.test(dpReact), "DatePickerInput + DatePickerHint")
  record("7 no calendar-component prop: the calendar is composed from Calendar parts inside DatePickerContent", dpPicks.calendarProp === "no" && dpPicks.reexports.length > 0, `calendarProp=${dpPicks.calendarProp}`)
  record("7 DatePickerOptions carries the whole CalendarOptions set", dpPicks.options.includes("Omit<CalendarOptions"), dpPicks.options)
}

/* ================================================================== */
/* 5/6 live ARIA + keyboard                                           */
/* ================================================================== */

async function partsLive(browser) {
  log("--- 5/6 live behaviour: Tabs, Toolbar, Slider ---")
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } })
  attachConsole(page, "R2-parts")
  await page.goto(`${R2}?case=parts&css=with`)
  await page.waitForSelector("#tabs")
  await page.waitForTimeout(250)

  const tabsAttrs = await page.evaluate(() => {
    const root = document.getElementById("tabs")
    const list = document.getElementById("tabs-list")
    const at = (el) => (el ? Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) : null)
    return {
      root: at(root),
      list: at(list),
      tabs: [...document.querySelectorAll('[role="tab"]')].map((el) => at(el)),
      panels: [...document.querySelectorAll('[role="tabpanel"]')].map((el) => at(el)),
    }
  })
  log(`INFO 5 tabs root ${j(tabsAttrs.root)}`)
  log(`INFO 5 tabs list ${j(tabsAttrs.list)}`)
  log(`INFO 5 tabs: ${j(tabsAttrs.tabs)}`)
  log(`INFO 5 panels: ${j(tabsAttrs.panels)}`)
  record("5 tablist exposes orientation as data-orientation", tabsAttrs.list?.["data-orientation"] === "horizontal", j({ "data-orientation": tabsAttrs.list?.["data-orientation"], "aria-orientation": tabsAttrs.list?.["aria-orientation"] ?? null }))
  record(
    "5 tablist does not set aria-orientation (toolbar does)",
    !("aria-orientation" in (tabsAttrs.list ?? {})),
    `tablist aria-orientation=${j(tabsAttrs.list?.["aria-orientation"] ?? null)}; tabs-tab attrs include data-orientation=${j(tabsAttrs.tabs[0]?.["data-orientation"])}`
  )
  record("5 tabs are one tab stop (roving tabindex)", tabsAttrs.tabs.filter((t) => t.tabindex === "0").length === 1 && tabsAttrs.tabs.filter((t) => t.tabindex === "-1").length === 2, j(tabsAttrs.tabs.map((t) => [t.value ?? t.id, t.tabindex])))

  // activation=manual: arrow moves focus without selecting
  await page.focus('[role="tab"]')
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(120)
  const afterArrow = await page.evaluate(() => ({
    active: document.activeElement?.textContent,
    selected: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent,
  }))
  log(`INFO 5 after ArrowRight (activation=manual): ${j(afterArrow)}`)
  record("5 manual activation: ArrowRight moves focus without selecting", afterArrow.active === "Two" && afterArrow.selected === "One", j(afterArrow))
  await page.keyboard.press("Enter")
  await page.waitForTimeout(120)
  const afterEnter = await page.evaluate(() => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent)
  log(`INFO 5 after Enter: selected=${j(afterEnter)}`)
  record("5 Enter selects the focused tab in manual mode", afterEnter === "Two", j(afterEnter))

  const toolbarAttrs = await page.evaluate(() => {
    const root = document.getElementById("toolbar")
    const at = (el) => (el ? Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) : null)
    return { root: at(root), buttons: [...root.querySelectorAll('[data-slot="toolbar-button"]')].map(at) }
  })
  log(`INFO 5 toolbar root ${j(toolbarAttrs.root)}`)
  log(`INFO 5 toolbar buttons ${j(toolbarAttrs.buttons)}`)
  record("5 toolbar exposes role=toolbar and aria-orientation", toolbarAttrs.root?.role === "toolbar" && toolbarAttrs.root?.["aria-orientation"] === "horizontal", j({ role: toolbarAttrs.root?.role, o: toolbarAttrs.root?.["aria-orientation"] }))
  await page.focus("#tb-1")
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(120)
  const tb1 = await page.evaluate(() => document.activeElement?.id)
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(120)
  const tb2 = await page.evaluate(() => document.activeElement?.id)
  log(`INFO 5 toolbar roving focus: ArrowRight -> ${j(tb1)} -> ${j(tb2)}`)
  record("5 Toolbar provides roving focus with arrow keys", tb1 === "tb-2" && tb2 === "tb-3", `${j(tb1)} then ${j(tb2)}`)
  record("5 a disabled toolbar item stays focusable (aria-disabled)", toolbarAttrs.buttons.some((b) => b["aria-disabled"] === "true"), j(toolbarAttrs.buttons.map((b) => [b.id, b["aria-disabled"]])))

  const sliderAttrs = await page.evaluate(() => {
    const input = document.querySelector('#slider input[role="slider"]')
    const at = (el) => (el ? Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) : null)
    return {
      input: at(input),
      value: document.getElementById("slider-value")?.getAttribute("data-slot"),
      valueText: document.getElementById("slider-value")?.textContent,
      rangeInputs: [...document.querySelectorAll('#slider-range input[role="slider"]')].map(at),
      rangeValue: document.getElementById("slider-range-value")?.textContent,
    }
  })
  log(`INFO 6 slider thumb input ${j(sliderAttrs.input)}`)
  log(`INFO 6 slider SliderValue ${j(sliderAttrs.value)} text=${j(sliderAttrs.valueText)}`)
  log(`INFO 6 range thumbs ${j(sliderAttrs.rangeInputs)} value=${j(sliderAttrs.rangeValue)}`)
  record("6 the thumb is a native input[type=range] with role=slider and aria-valuetext", sliderAttrs.input?.type === "range" && sliderAttrs.input?.role === "slider" && "aria-valuetext" in sliderAttrs.input, j(sliderAttrs.input))
  record("6 a range slider has one input per thumb", sliderAttrs.rangeInputs.length === 2, j(sliderAttrs.rangeInputs.map((i) => [i.min, i.max, i.value])))
  record("6 neighbouring thumbs clamp the input's min/max", sliderAttrs.rangeInputs[0]?.max === "79" && sliderAttrs.rangeInputs[1]?.min === "21", j(sliderAttrs.rangeInputs.map((i) => [i.min, i.max])))

  // Keyboard: Home / End / PageUp / PageDown / arrows.
  await page.focus('#slider input[role="slider"]')
  const readSlider = () => page.evaluate(() => document.querySelector('#slider input[role="slider"]').value)
  const steps = {}
  await page.keyboard.press("Home")
  steps.home = await readSlider()
  await page.keyboard.press("End")
  steps.end = await readSlider()
  await page.keyboard.press("Home")
  await page.keyboard.press("PageUp")
  steps.pageUpFrom0 = await readSlider()
  await page.keyboard.press("PageDown")
  steps.pageDown = await readSlider()
  await page.keyboard.press("ArrowRight")
  steps.arrowRight = await readSlider()
  await page.keyboard.press("ArrowLeft")
  steps.arrowLeft = await readSlider()
  await page.keyboard.press("Shift+ArrowRight")
  steps.shiftRight = await readSlider()
  log(`INFO 6 slider keys from a fresh Home: ${j(steps)}`)
  record("6 Home/End go to the bounds", steps.home === "0" && steps.end === "100", `Home=${steps.home} End=${steps.end}`)
  record("6 PageUp/PageDown move by largeStep (10 steps)", steps.pageUpFrom0 === "10" && steps.pageDown === "0", `PageUp=${steps.pageUpFrom0} PageDown=${steps.pageDown}`)
  record("6 ArrowRight adds one step, Shift+ArrowRight adds largeStep", steps.arrowRight === "1" && steps.arrowLeft === "0" && steps.shiftRight === "10", j(steps))

  // RTL
  const rtlBefore = await page.evaluate(() => document.querySelector('#slider-rtl input[role="slider"]').value)
  await page.focus('#slider-rtl input[role="slider"]')
  await page.keyboard.press("ArrowRight")
  const rtlRight = await page.evaluate(() => document.querySelector('#slider-rtl input[role="slider"]').value)
  await page.keyboard.press("ArrowLeft")
  const rtlLeft = await page.evaluate(() => document.querySelector('#slider-rtl input[role="slider"]').value)
  log(`INFO 6 RTL slider (dir=rtl, step=10): before=${rtlBefore} ArrowRight=${rtlRight} ArrowLeft=${rtlLeft}`)
  record("6 RTL: ArrowRight does not increase the value", Number(rtlRight) <= Number(rtlBefore), `before=${rtlBefore} after ArrowRight=${rtlRight}`)

  await page.close()

  // Vertical tabs: does the orientation reach ARIA, and do the keys follow it?
  const vpage = await browser.newPage({ viewport: { width: 900, height: 900 } })
  attachConsole(vpage, "R2-tabs-vertical")
  await vpage.goto(`${R2}?case=parts&css=with&tabs=vertical`)
  await vpage.waitForSelector("#tabs-list")
  await vpage.waitForTimeout(250)
  const vertical = await vpage.evaluate(() => {
    const list = document.getElementById("tabs-list")
    const at = (el) => Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]))
    return { list: at(list), tab: at(document.querySelector('[role="tab"]')) }
  })
  log(`INFO 5 vertical tabs list ${j(vertical.list)}`)
  await vpage.focus('[role="tab"]')
  await vpage.keyboard.press("ArrowDown")
  await vpage.waitForTimeout(120)
  const down = await vpage.evaluate(() => document.activeElement?.textContent)
  await vpage.keyboard.press("ArrowRight")
  await vpage.waitForTimeout(120)
  const right = await vpage.evaluate(() => document.activeElement?.textContent)
  log(`INFO 5 vertical tabs: ArrowDown -> ${j(down)}, then ArrowRight -> ${j(right)}`)
  record("5 a vertical tablist uses ArrowDown/ArrowUp and ignores ArrowLeft/ArrowRight", down === "Two" && right === "Two", `ArrowDown→${j(down)} ArrowRight→${j(right)}`)
  record(
    "5 a vertical tablist sets aria-orientation=vertical",
    vertical.list["aria-orientation"] === "vertical" && vertical.list["data-orientation"] === "vertical",
    j({ "aria-orientation": vertical.list["aria-orientation"] ?? null, "data-orientation": vertical.list["data-orientation"] })
  )
  await vpage.close()
}

/* ================================================================== */
/* 8. Select keepMounted={false}                                      */
/* ================================================================== */

async function keepMountedFalse(browser) {
  log("--- 8. Select closed content with keepMounted={false} ---")
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  attachConsole(page, "R2-keepfalse")
  await page.goto(`${R2}?case=select-keepfalse&css=with`)
  await page.waitForSelector("#k-trigger")
  await page.click("#k-trigger")
  await page.waitForTimeout(300)
  const openState = await page.evaluate(() => ({
    present: !!document.getElementById("k-content"),
    expanded: document.getElementById("k-trigger").getAttribute("aria-expanded"),
  }))
  await page.locator('[data-slot="select-item"]', { hasText: "Vue" }).first().click()
  const timeline = []
  for (const wait of [0, 200, 400, 1000, 2000]) {
    if (wait) await page.waitForTimeout(wait)
    timeline.push(
      await page.evaluate(() => ({
        present: !!document.getElementById("k-content"),
        expanded: document.getElementById("k-trigger").getAttribute("aria-expanded"),
        value: document.getElementById("k-value").textContent,
      }))
    )
  }
  log(`INFO 8 open: ${j(openState)}`)
  log(`INFO 8 after close, sampled at 0/200/600/1600/3600ms: ${j(timeline)}`)
  const gone = timeline.every((t) => t.present === false)
  record("8 keepMounted={false} unmounts the closed Select content", gone, gone ? "element gone" : `still present at the last sample: ${j(timeline[timeline.length - 1])}`)
  record("8 the selection still applied while unmounted", timeline[timeline.length - 1].value === "Vue", j(timeline[timeline.length - 1].value))
  await page.close()
  return { openState, timeline }
}

/* ================================================================== */

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
try {
  await cssProbe(browser)
} catch (err) {
  record("1 probe completed", false, String(err?.stack ?? err))
}
try {
  await bundlePosition()
} catch (err) {
  record("2 probe completed", false, String(err?.stack ?? err))
}
try {
  await positionRuntime(browser)
} catch (err) {
  record("3 probe completed", false, String(err?.stack ?? err))
}
try {
  apiShapes()
} catch (err) {
  record("4-7 .d.ts probe completed", false, String(err?.stack ?? err))
}
try {
  await partsLive(browser)
} catch (err) {
  record("5/6 live probe completed", false, String(err?.stack ?? err))
}
try {
  await keepMountedFalse(browser)
} catch (err) {
  record("8 probe completed", false, String(err?.stack ?? err))
}
await browser.close()

log("")
if (consoleLog.length === 0) log("CONSOLE: (no messages)")
else {
  log(`CONSOLE: ${consoleLog.length} message(s)`)
  for (const m of consoleLog) log(`  [${m.probe}][${m.type}] ${m.text}`)
}
log("")
log(`SUMMARY: ${total} assertions, ${passed} passed, ${failed} failed`)
if (failed > 0) {
  log("FAILED ASSERTIONS:")
  for (const f of failures) log(`  - ${f}`)
  process.exitCode = 1
}
