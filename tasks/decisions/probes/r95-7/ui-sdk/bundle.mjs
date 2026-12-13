// Probe E: what each entry costs after minification, with React external.
import { execSync } from "node:child_process"
import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "vite"

const HERE = dirname(fileURLToPath(import.meta.url))
const ENTRIES = join(HERE, "bundle-entries")

mkdirSync(ENTRIES, { recursive: true })

const entries = {
  popover: `export { Popover, PopoverTrigger, PopoverContent } from "@ui-sdk/react/popover"\n`,
  select: `export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectItemText } from "@ui-sdk/react/select"\n`,
  root: `export * from "@ui-sdk/react"\n`,
}

for (const [name, source] of Object.entries(entries)) {
  writeFileSync(join(ENTRIES, `${name}.js`), source)
}

const external = ["react", "react-dom", "react/jsx-runtime"]
const externalWithCore = [...external, "@ui-sdk/core", /^@ui-sdk\/core\//]

function gzipBytes(file) {
  const out = execSync(`gzip -c ${JSON.stringify(file)} | wc -c`)
  return Number(out.toString().trim())
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]
  )
}

const report = []

for (const key of ["popover", "select", "root"]) {
  const outDir = join(HERE, "bundle-out", key)
  rmSync(outDir, { recursive: true, force: true })
  const entry = join(ENTRIES, `${key}.js`)
  console.log(`\n=== BUILD ${key} (${entry}) ===`)
  try {
    await build({
      configFile: false,
      logLevel: "warn",
      build: {
        outDir,
        emptyOutDir: true,
        minify: true,
        target: "es2022",
        lib: {
          entry,
          formats: ["es"],
          fileName: () => `${key}.js`,
        },
        rollupOptions: { external },
      },
    })
  } catch (err) {
    const message = String(err?.message ?? err)
    console.log(`BUILD FAILED for ${key}: ${message}`)
    report.push({ key, ok: false, error: message })
    continue
  }

  const files = walk(outDir)
  const js = files.filter((f) => f.endsWith(".js"))
  for (const file of js) {
    const raw = readFileSync(file)
    const text = raw.toString("utf8")
    const gz = gzipBytes(file)
    const inlinedCore = /node_modules\/@ui-sdk\/core/.test(text)
    const coreMarker = /--arrow-offset|computePlacement/.test(text)
    const reactExternal = /from\s*["']react["']|require\(["']react["']\)/.test(text)
    console.log(
      `  ${file.replace(HERE + "/", "")}  raw=${raw.length}B  gzip=${gz}B  core-inlined=${inlinedCore} core-marker=${coreMarker} react-external=${reactExternal}`
    )
    report.push({
      key,
      ok: true,
      file: file.replace(HERE + "/", ""),
      rawBytes: raw.length,
      gzipBytes: gz,
      coreInlined: inlinedCore,
      coreMarker,
      reactExternal,
    })
  }
}

console.log("\n=== BUNDLE SUMMARY ===")
for (const r of report) {
  if (!r.ok) {
    console.log(`FAIL ${r.key}: ${r.error}`)
  } else {
    console.log(
      `BUNDLE ${r.key}: raw=${r.rawBytes} gzip=${r.gzipBytes} core-inlined=${r.coreInlined} react-external=${r.reactExternal}`
    )
  }
}

// Supplementary: how much of each is the @ui-sdk/react wrapper alone, with the
// core left external. Not one of the three required builds.
console.log("\n=== SUPPLEMENTARY: core external (react wrapper only) ===")
for (const key of ["popover", "select"]) {
  const outDir = join(HERE, "bundle-out", `${key}-core-external`)
  rmSync(outDir, { recursive: true, force: true })
  try {
    await build({
      configFile: false,
      logLevel: "silent",
      build: {
        outDir,
        emptyOutDir: true,
        minify: true,
        target: "es2022",
        lib: { entry: join(ENTRIES, `${key}.js`), formats: ["es"], fileName: () => `${key}.js` },
        rollupOptions: { external: externalWithCore },
      },
    })
    const file = walk(outDir).find((f) => f.endsWith(".js"))
    const raw = readFileSync(file)
    console.log(`BUNDLE ${key} (core external): raw=${raw.length} gzip=${gzipBytes(file)}`)
  } catch (err) {
    console.log(`BUNDLE ${key} (core external) FAILED: ${String(err?.message ?? err).split("\n")[0]}`)
  }
}
