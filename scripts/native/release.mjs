// The fork's release: `node scripts/native/release.mjs check` confirms it can
// go out, `node scripts/native/release.mjs notes` prints its release notes.
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "../..")
const packages = ["core", "react", "react-native"]
const readJson = (file) =>
  JSON.parse(readFileSync(path.join(root, file), "utf8"))
const upstreamCommit = readJson("packages/react-native/registry.json").upstream
const atUpstream = (file) => {
  try {
    return execFileSync("git", ["show", `${upstreamCommit}:${file}`], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
  } catch {
    return undefined
  }
}
const onDisk = (file) =>
  existsSync(path.join(root, file))
    ? readFileSync(path.join(root, file), "utf8")
    : undefined
const filesAtUpstream = (dir) =>
  execFileSync("git", ["ls-tree", "--name-only", `${upstreamCommit}:${dir}`], {
    cwd: root,
    encoding: "utf8",
  })
    .trim()
    .split("\n")

const { version } = readJson("scripts/native/version.json")
const upstreamVersion = readJson("packages/core/package.json").version
const statement = `Contains upstream \`@ui-sdk\` ${upstreamVersion}.`

function changes() {
  const changelog = readFileSync(
    path.join(import.meta.dirname, "CHANGELOG.md"),
    "utf8"
  )
  const [, section] = changelog.split(`\n## ${version}\n`)
  return section?.split("\n## ")[0].trim()
}

function problems() {
  const found = []
  const section = changes()
  if (section === undefined) {
    found.push(`scripts/native/CHANGELOG.md has no section for ${version}.`)
  } else if (!section.includes(statement)) {
    found.push(
      `scripts/native/CHANGELOG.md: the section for ${version} must state "${statement}"`
    )
  }
  const shared = filesAtUpstream("packages")
  for (const name of shared) {
    const manifest = `packages/${name}/package.json`
    const before = JSON.parse(atUpstream(manifest)).version
    const now = JSON.parse(onDisk(manifest)).version
    if (now !== before) {
      found.push(`${manifest}: version ${now}, upstream's is ${before}.`)
    }
    const changelog = `packages/${name}/CHANGELOG.md`
    if (onDisk(changelog) !== atUpstream(changelog)) {
      found.push(`${changelog} changed since upstream.`)
    }
  }
  const changesets = new Set([
    ...execFileSync(
      "git",
      ["ls-tree", "-r", "--name-only", upstreamCommit, "--", ".changeset"],
      { cwd: root, encoding: "utf8" }
    )
      .trim()
      .split("\n"),
    ...readdirSync(path.join(root, ".changeset"), { recursive: true }).map(
      (file) => `.changeset/${file}`
    ),
  ])
  for (const changeset of changesets) {
    if (
      changeset.endsWith(".md") &&
      onDisk(changeset) !== atUpstream(changeset)
    ) {
      found.push(`${changeset} was added or changed since upstream.`)
    }
  }
  return found
}

function notes() {
  return [
    `Contains upstream \`@ui-sdk\` ${upstreamVersion}, from vercel-labs/ui@${upstreamCommit}.`,
    "",
    ...packages.map(
      (name) =>
        `- [\`@rn-ui-sdk/${name}@${version}\`](https://www.npmjs.com/package/@rn-ui-sdk/${name}/v/${version})`
    ),
    "",
    changes().replace(statement, "").trim(),
    "",
  ].join("\n")
}

const command = process.argv[2]
if (command !== "check" && command !== "notes") {
  console.error("Usage: node scripts/native/release.mjs check|notes")
  process.exit(1)
}
const found = problems()
if (found.length) {
  console.error(found.join("\n"))
  process.exit(1)
}
if (command === "check") {
  console.log(`@rn-ui-sdk ${version} can be released.`)
} else {
  process.stdout.write(notes())
}
