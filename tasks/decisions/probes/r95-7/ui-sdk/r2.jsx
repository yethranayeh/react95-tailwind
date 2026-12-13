import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"

import {
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
} from "@ui-sdk/react/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs"
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@ui-sdk/react/toolbar"
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider"

import "./r2-plain.css"

const params = new URLSearchParams(window.location.search)
const caseName = params.get("case") ?? "popover"
const wantCss = params.get("css") === "with"
const arrowPx = Number(params.get("arrowsize") ?? "10")

// Load the package CSS before mounting, so nothing is measured mid-stylesheet.
if (wantCss) {
  await import("./styles.css")
}
window.__r2CssLoaded = wantCss

/** Remove everything ui-sdk injected at runtime, and say what was removed. */
window.__stripUiSdkCss = () => {
  const removed = []
  for (const el of [...document.head.querySelectorAll('style[id^="ui-sdk-"]')]) {
    removed.push({ id: el.id, length: (el.textContent ?? "").length })
    el.remove()
  }
  const sheets = [...document.adoptedStyleSheets]
  if (sheets.length) {
    document.adoptedStyleSheets = []
    removed.push({ adoptedStyleSheets: sheets.length })
  }
  return removed
}

/** What the package injected at runtime, without removing it. */
window.__uiSdkCss = () =>
  [...document.head.querySelectorAll('style[id^="ui-sdk-"]')].map((el) => ({
    id: el.id,
    length: (el.textContent ?? "").length,
    head: (el.textContent ?? "").slice(0, 160),
  }))

function describe(el) {
  if (!el) return null
  const cs = getComputedStyle(el)
  const r = el.getBoundingClientRect()
  return {
    rect: { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left },
    display: cs.display,
    position: cs.position,
    inset: cs.inset,
    left: cs.left,
    top: cs.top,
    right: cs.right,
    bottom: cs.bottom,
    maxHeight: cs.maxHeight,
    minWidth: cs.minWidth,
    overflowY: cs.overflowY,
    background: cs.backgroundColor,
    border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
    padding: cs.padding,
    margin: cs.margin,
    color: cs.color,
    visibility: cs.visibility,
    opacity: cs.opacity,
    zIndex: cs.zIndex,
  }
}
window.__describe = describe

function PopoverCase() {
  const count = Number(params.get("items") ?? "8")
  const base = ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel"]
  const items = Array.from({ length: count }, (_, i) => base[i % base.length] + (i >= base.length ? ` ${Math.floor(i / base.length) + 1}` : ""))
  const arrowStyle = arrowPx > 0 ? { width: arrowPx, height: arrowPx, background: "black" } : undefined
  return (
    <Popover>
      <PopoverTrigger id="a-trigger">Edge popover</PopoverTrigger>
      <PopoverContent id="a-content" side="bottom" align="start">
        <ul id="a-list">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <PopoverArrow id="a-arrow" style={arrowStyle} />
      </PopoverContent>
    </Popover>
  )
}

function PositionCase() {
  const anchorRef = useRef(null)
  const popupRef = useRef(null)
  const staticRef = useRef(null)
  const [log, setLog] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { position } = await import("@ui-sdk/core")
      if (cancelled) return
      const anchor = anchorRef.current
      const popup = popupRef.current
      const stat = staticRef.current
      const before = { popup: describe(popup), static: describe(stat) }
      const cleanup = position(anchor, popup, { side: "bottom", align: "start", sideOffset: 8 })
      const cleanupStatic = position(anchor, stat, { side: "bottom", align: "start", sideOffset: 8 })
      await new Promise((r) => setTimeout(r, 120))
      const after = { popup: describe(popup), static: describe(stat) }
      const read = (el) => ({
        styleAttr: el.getAttribute("style"),
        dataSide: el.getAttribute("data-side"),
        dataAlign: el.getAttribute("data-align"),
        availableHeight: getComputedStyle(el).getPropertyValue("--available-height").trim(),
        availableWidth: getComputedStyle(el).getPropertyValue("--available-width").trim(),
        transformOrigin: getComputedStyle(el).getPropertyValue("--transform-origin").trim(),
      })
      window.__positionResult = {
        before,
        after,
        popup: read(popup),
        static: read(stat),
      }
      window.__positionCleanup = () => {
        cleanup()
        cleanupStatic()
      }
      setLog(window.__positionResult)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div style={{ padding: 24 }}>
      <div
        id="p-anchor"
        ref={anchorRef}
        style={{ position: "absolute", left: 600, top: 400, width: 120, height: 32, background: "#ddd" }}
      >
        anchor
      </div>
      <div id="p-popup" ref={popupRef} style={{ position: "fixed", width: 240, height: 180, background: "#fdd" }}>
        fixed popup
      </div>
      <div id="p-static" ref={staticRef} style={{ width: 240, height: 180, background: "#dfd", marginTop: 24 }}>
        static popup
      </div>
      <pre id="p-log" style={{ marginTop: 260, fontSize: 10 }}>
        {log ? "positioned" : "pending"}
      </pre>
    </div>
  )
}

function SelectKeepFalse() {
  const [value, setValue] = useState(null)
  const items = ["React", "Remix", "Vue", "Svelte", "Angular", "Solid"]
  return (
    <div style={{ padding: 16 }}>
      <Select
        value={value}
        onValueChange={(next) => setValue(next)}
      >
        <SelectTrigger id="k-trigger" aria-label="Framework">
          <SelectValue placeholder="Pick a framework" />
        </SelectTrigger>
        <SelectContent id="k-content" keepMounted={false}>
          {items.map((item) => (
            <SelectItem key={item} value={item}>
              <SelectItemText>{item}</SelectItemText>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <output id="k-value">{value == null ? "" : String(value)}</output>
    </div>
  )
}

function PartsCase() {
  const [tab, setTab] = useState("one")
  const [slider, setSlider] = useState(50)
  const [range, setRange] = useState([20, 80])
  const vertical = params.get("tabs") === "vertical"
  return (
    <div style={{ padding: 16 }}>
      <Tabs
        id="tabs"
        value={tab}
        onValueChange={(next) => setTab(next ?? "one")}
        activation="manual"
        orientation={vertical ? "vertical" : "horizontal"}
      >
        <TabsList id="tabs-list">
          <TabsTab value="one">One</TabsTab>
          <TabsTab value="two">Two</TabsTab>
          <TabsTab value="three">Three</TabsTab>
        </TabsList>
        <TabsPanel value="one">Panel one</TabsPanel>
        <TabsPanel value="two">Panel two</TabsPanel>
        <TabsPanel value="three">Panel three</TabsPanel>
      </Tabs>

      <Toolbar id="toolbar" orientation="horizontal" style={{ marginTop: 24 }}>
        <ToolbarButton id="tb-1">Bold</ToolbarButton>
        <ToolbarButton id="tb-2">Italic</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton id="tb-3" disabled>
          Underline
        </ToolbarButton>
      </Toolbar>

      <div style={{ marginTop: 24 }}>
        <Slider id="slider" value={slider} onValueChange={(next) => setSlider(next)}>
          <SliderValue id="slider-value" />
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb id="slider-thumb" aria-label="Volume" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>

      <div style={{ marginTop: 24 }}>
        <Slider id="slider-range" value={range} onValueChange={(next) => setRange(next)} minStepsBetweenThumbs={1}>
          <SliderValue id="slider-range-value" />
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb id="range-thumb-0" index={0} aria-label="Minimum" />
              <SliderThumb id="range-thumb-1" index={1} aria-label="Maximum" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>

      <div style={{ marginTop: 24 }} dir="rtl">
        <Slider id="slider-rtl" defaultValue={50} step={10} largeStep={30}>
          <SliderValue id="slider-rtl-value" />
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb id="slider-rtl-thumb" aria-label="RTL volume" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
    </div>
  )
}

function App() {
  if (caseName === "popover") return <PopoverCase />
  if (caseName === "position") return <PositionCase />
  if (caseName === "select-keepfalse") return <SelectKeepFalse />
  if (caseName === "parts") return <PartsCase />
  return <p>unknown case</p>
}

createRoot(document.getElementById("root")).render(<App />)
