import { useState } from "react"
import { createRoot } from "react-dom/client"

import "./styles.css"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ui-sdk/react/popover"
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "@ui-sdk/react/tree"

const params = new URLSearchParams(window.location.search)
const probe = params.get("probe") ?? "a"

/* ------------------------------------------------------------------ */
/* Shared observability for the Playwright script                      */
/* ------------------------------------------------------------------ */

/** Every onOpenChange / onValueChange reason, in order. */
window.__reasons = []
window.__clearReasons = () => {
  window.__reasons.length = 0
}
const record = (label, open, details) => {
  window.__reasons.push({ label, open, reason: details?.reason ?? null })
}

/* ------------------------------------------------------------------ */
/* Probe A/B: popover at the viewport edge                             */
/* ------------------------------------------------------------------ */

const A_ITEMS = [
  "Alpha",
  "Bravo",
  "Charlie",
  "Delta",
  "Echo",
  "Foxtrot",
  "Golf",
  "Hotel",
]

function ProbeA() {
  return (
    <Popover onOpenChange={(open, details) => record("A", open, details)}>
      <PopoverTrigger id="a-trigger">Edge popover</PopoverTrigger>
      <PopoverContent id="a-content" side="bottom" align="start">
        <ul>
          {A_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function ProbeB() {
  return (
    <>
      <Popover onOpenChange={(open, details) => record("B", open, details)}>
        <PopoverTrigger id="b-trigger">Focus popover</PopoverTrigger>
        <PopoverContent id="b-content" side="bottom" align="start">
          <input id="b-input" aria-label="Note" />
          <button id="b-inside" type="button">
            Inside
          </button>
        </PopoverContent>
      </Popover>
      <button id="b-after" type="button">
        After
      </button>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Probe C: Select on touch                                            */
/* ------------------------------------------------------------------ */

const C_ITEMS = ["React", "Remix", "Vue", "Svelte", "Angular", "Solid"]

function ProbeC() {
  const [value, setValue] = useState(null)
  return (
    <div style={{ padding: 16 }}>
      <Select
        value={value}
        onValueChange={(next, details) => {
          record("C", next, details)
          setValue(next)
        }}
      >
        <SelectTrigger id="c-trigger" aria-label="Framework">
          <SelectValue placeholder="Pick a framework" />
        </SelectTrigger>
        <SelectContent id="c-content">
          {C_ITEMS.map((item) => (
            <SelectItem key={item} value={item}>
              <SelectItemText>{item}</SelectItemText>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <output id="c-value">{value == null ? "" : String(value)}</output>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Probe D: Tree and Calendar                                          */
/* ------------------------------------------------------------------ */

const D_TREE = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/index.ts", label: "index.ts" },
      { value: "src/button.tsx", label: "button.tsx", disabled: true },
    ],
  },
  { value: "README.md", label: "README.md" },
]

function DItems({ items }) {
  return items.map((item) => (
    <TreeItem key={item.value} value={item.value} disabled={item.disabled}>
      <TreeItemLabel>
        {item.children ? <TreeItemIndicator>▸</TreeItemIndicator> : null}
        <span>{item.label}</span>
      </TreeItemLabel>
      {item.children ? (
        <TreeGroup>
          <DItems items={item.children} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ))
}

function ProbeD() {
  const [expanded, setExpanded] = useState(["src"])
  const [value, setValue] = useState("src/index.ts")
  const [month, setMonth] = useState("2026-10")
  const [date, setDate] = useState("2026-10-16")

  return (
    <div style={{ padding: 16, display: "grid", gap: 24 }}>
      <div>
        <Tree
          id="d-tree"
          expanded={expanded}
          onExpandedChange={(next, details) => {
            record("D-tree-expanded", null, details)
            setExpanded(next)
          }}
          value={value}
          onValueChange={(next, details) => {
            record("D-tree-value", null, details)
            setValue(next)
          }}
        >
          <DItems items={D_TREE} />
        </Tree>
        <output id="d-tree-expanded">{expanded.join(",")}</output>
        <output id="d-tree-value">{value ?? ""}</output>
      </div>
      <div>
        <Calendar
          id="d-calendar"
          mode="single"
          value={date}
          onValueChange={(next, details) => {
            record("D-calendar-value", null, details)
            setDate(next)
          }}
          month={month}
          onMonthChange={(next, details) => {
            record("D-calendar-month", null, details)
            setMonth(next)
          }}
        >
          <div data-slot="row">
            <CalendarPrevious>‹</CalendarPrevious>
            <CalendarHeading />
            <CalendarNext>›</CalendarNext>
          </div>
          <CalendarGrid>
            <CalendarWeekdays>
              {(index) => <CalendarWeekday index={index} />}
            </CalendarWeekdays>
            <CalendarWeeks>
              {(cell) => <CalendarDay value={cell.date} />}
            </CalendarWeeks>
          </CalendarGrid>
        </Calendar>
        <output id="d-calendar-value">{date ?? ""}</output>
        <output id="d-calendar-month">{month}</output>
      </div>
      <div>
        <p>Bare Calendar, no children:</p>
        <Calendar id="d-calendar-bare" defaultValue="2026-10-16" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function App() {
  if (probe === "a") {
    return (
      <>
        <ProbeA />
        <ProbeB />
      </>
    )
  }
  if (probe === "b") return <ProbeB />
  if (probe === "c") return <ProbeC />
  if (probe === "d") return <ProbeD />
  return <p>unknown probe</p>
}

// No StrictMode: the probe measures library behaviour, not double-invocation noise.
createRoot(document.getElementById("root")).render(<App />)
