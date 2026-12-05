// Packs core and the React and native adapters under `@rn-ui-sdk`, at the
// version in `version.json`, building each and staging copies so the repo is
// left as it was: `node scripts/native/pack.mjs <out-dir>`.
import { execFileSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "../..")
const packages = ["core", "react", "react-native"]
const publishedNames = /@ui-sdk\/(core|react-native|react)\b/g
const rewrittenFiles = /\.(js|d\.ts|map|md|txt)$/
// The skill's `@ui-sdk/*` trigger, bare `@ui-sdk` and `@ui-sdk/<framework>/` paths.
const skillScope = /@ui-sdk(?=\/\*|\/<|`)/g

// Upstream's skill also names Vue, Svelte, Solid and web components, which
// the fork doesn't publish: those keep upstream's `@ui-sdk/core`.
const reactNativeLine =
  "For React Native, also read [references/react-native.md](references/react-native.md): it says what changes on iOS and Android."
const skillEdits = {
  "skills/ui-sdk/SKILL.md": [
    [
      "`<framework>` is `react`, `vue`, `svelte`, `solid`, `web` or `react-native`.",
      "`<framework>` is `react` or `react-native`.",
    ],
    [
      reactNativeLine,
      `${reactNativeLine}\n\nThis copy ships in \`@rn-ui-sdk/core\`, for React and React Native. Vue, Svelte, Solid and web components use upstream \`@ui-sdk/*\` packages with upstream \`@ui-sdk/core\`.`,
    ],
  ],
  "skills/ui-sdk/references/create-component.md": [
    [
      "its own adapter package at the same version as `@rn-ui-sdk/core`.",
      "its own adapter package at the same version as the core it pairs with: `@rn-ui-sdk/core` for React and React Native, upstream `@ui-sdk/core` for the rest.",
    ],
  ],
}
const unrewritten = new Set(["skills/ui-sdk/references/web-components.md"])

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"))
const rename = (name) => name.replace(publishedNames, "@rn-ui-sdk/$1")

function rewrite(file, text) {
  if (unrewritten.has(file)) {
    return text
  }
  let rewritten = rename(text)
  if (file.startsWith("skills/ui-sdk/") && file.endsWith(".md")) {
    rewritten = rewritten.replace(skillScope, "@rn-ui-sdk")
  }
  for (const [from, to] of skillEdits[file] ?? []) {
    if (!rewritten.includes(from)) {
      throw new Error(`${file} no longer says: ${from}`)
    }
    rewritten = rewritten.replace(from, to)
  }
  return rewritten
}

function publishedManifest(name, manifest, version) {
  const {
    publishConfig: _publishConfig,
    scripts: _scripts,
    devDependencies: _devDependencies,
    private: _private,
    ...published
  } = { ...manifest, ...manifest.publishConfig }
  published.name = rename(manifest.name)
  published.version = version
  published.repository = {
    type: "git",
    url: "git+https://github.com/floklein/rn-ui.git",
    directory: `packages/${name}`,
  }
  published.homepage = "https://github.com/floklein/rn-ui#readme"
  published.bugs = "https://github.com/floklein/rn-ui/issues"
  published.files = [...manifest.files, "CHANGELOG.md"]
  for (const field of [
    "dependencies",
    "peerDependencies",
    "peerDependenciesMeta",
  ]) {
    if (published[field]) {
      published[field] = Object.fromEntries(
        Object.entries(published[field]).map(([name, range]) => [
          rename(name),
          String(range).startsWith("workspace:") ? `^${version}` : range,
        ])
      )
    }
  }
  return published
}

function stage(name, version, stageDir) {
  const packageDir = path.join(root, "packages", name)
  const manifest = readJson(path.join(packageDir, "package.json"))
  const into = path.join(stageDir, name)
  for (const entry of manifest.files) {
    if (existsSync(path.join(packageDir, entry))) {
      cpSync(path.join(packageDir, entry), path.join(into, entry), {
        recursive: true,
      })
    }
  }
  cpSync(path.join(root, "LICENSE"), path.join(into, "LICENSE"))
  cpSync(
    path.join(import.meta.dirname, "CHANGELOG.md"),
    path.join(into, "CHANGELOG.md")
  )
  for (const file of readdirSync(into, { recursive: true })) {
    if (rewrittenFiles.test(file)) {
      const text = readFileSync(path.join(into, file), "utf8")
      writeFileSync(path.join(into, file), rewrite(file, text))
    }
  }
  writeFileSync(
    path.join(into, "package.json"),
    `${JSON.stringify(publishedManifest(name, manifest, version), null, 2)}\n`
  )
  return into
}

const outDir = path.resolve(process.argv[2] ?? "packed")
const stageDir = path.join(outDir, "stage")
const { version } = readJson(path.join(import.meta.dirname, "version.json"))
rmSync(stageDir, { recursive: true, force: true })
mkdirSync(stageDir, { recursive: true })
for (const name of packages) {
  execFileSync("pnpm", ["build"], {
    cwd: path.join(root, "packages", name),
    stdio: ["ignore", "ignore", "inherit"],
  })
}
execFileSync(process.execPath, ["scripts/package-docs.mjs", ...packages], {
  cwd: root,
  stdio: ["ignore", "ignore", "inherit"],
})
const tarballs = packages.map((name) => {
  const file = execFileSync(
    "npm",
    ["pack", "--ignore-scripts", "--pack-destination", outDir],
    { cwd: stage(name, version, stageDir), encoding: "utf8" }
  )
  return path.join(outDir, file.trim().split("\n").at(-1))
})
rmSync(stageDir, { recursive: true, force: true })
console.log(tarballs.join("\n"))
