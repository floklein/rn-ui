import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, before, beforeEach, test } from "node:test"

const root = path.resolve(import.meta.dirname, "../../..")
const checkout = path.join(
  mkdtempSync(path.join(tmpdir(), "rn-ui-sdk-release-")),
  "repo"
)
const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" })
const release = (...args) =>
  spawnSync(
    process.execPath,
    [path.join(checkout, "scripts/native/release.mjs"), ...args],
    { cwd: checkout, encoding: "utf8" }
  )
const edit = (file, change) => {
  const at = path.join(checkout, file)
  writeFileSync(at, change(readFileSync(at, "utf8")))
}

before(() => {
  git("worktree", "add", "--quiet", "--detach", checkout, "HEAD")
})
beforeEach(() => {
  execFileSync("git", ["checkout", "--", "."], { cwd: checkout })
  execFileSync("git", ["clean", "-fdq"], { cwd: checkout })
  cpSync(
    path.join(root, "scripts/native"),
    path.join(checkout, "scripts/native"),
    { recursive: true }
  )
})
after(() => {
  git("worktree", "remove", "--force", checkout)
  rmSync(path.dirname(checkout), { recursive: true, force: true })
})

test("the notes state the version, the upstream version it contains and its changes", () => {
  edit(
    "scripts/native/version.json",
    () => `${JSON.stringify({ version: "0.2.0" })}\n`
  )
  edit("scripts/native/CHANGELOG.md", (text) =>
    text.replace(
      "## 0.1.0",
      "## 0.2.0\n\nContains upstream `@ui-sdk` 0.1.0-beta.2.\n\n- Tabs scroll.\n\n## 0.1.0"
    )
  )
  const { status, stdout, stderr } = release("notes")
  assert.equal(status, 0, stderr)
  assert.match(
    stdout,
    /^Contains upstream `@ui-sdk` 0\.1\.0-beta\.2, from vercel-labs\/ui@[0-9a-f]{40}\.$/m
  )
  assert.match(stdout, /^- Tabs scroll\.$/m)
  assert.doesNotMatch(stdout, /## 0\.1\.0/)
  for (const name of ["core", "react", "react-native"]) {
    assert.ok(
      stdout.includes(
        `https://www.npmjs.com/package/@rn-ui-sdk/${name}/v/0.2.0`
      ),
      name
    )
  }
})

test("the check passes on the branch as it is", () => {
  const { status, stderr } = release("check")
  assert.equal(status, 0, stderr)
})

test("the check fails when the changelog has no section for the version", () => {
  edit(
    "scripts/native/version.json",
    () => `${JSON.stringify({ version: "0.2.0" })}\n`
  )
  const { status, stderr } = release("check")
  assert.equal(status, 1)
  assert.match(stderr, /CHANGELOG\.md has no section for 0\.2\.0/)
})

test("the check fails when the changelog names another upstream version", () => {
  edit("packages/core/package.json", (text) =>
    text.replace('"version": "0.1.0-beta.2"', '"version": "0.1.0-beta.3"')
  )
  edit("packages/react/package.json", (text) =>
    text.replace('"version": "0.1.0-beta.2"', '"version": "0.1.0-beta.3"')
  )
  const { status, stderr } = release("check")
  assert.equal(status, 1)
  assert.match(
    stderr,
    /0\.1\.0 must state "Contains upstream `@ui-sdk` 0\.1\.0-beta\.3\."/
  )
})

test("the check fails when a shared package's version or changelog changed", () => {
  edit("packages/vue/package.json", (text) =>
    text.replace(/"version": "[^"]+"/, '"version": "9.9.9"')
  )
  edit("packages/react/CHANGELOG.md", (text) => `${text}\n- A fork change.\n`)
  const { status, stderr } = release("check")
  assert.equal(status, 1)
  assert.match(stderr, /packages\/vue\/package\.json: version 9\.9\.9/)
  assert.match(stderr, /packages\/react\/CHANGELOG\.md changed/)
})

test("the check fails when a changeset was added or changed", () => {
  writeFileSync(
    path.join(checkout, ".changeset/native.md"),
    '---\n"@ui-sdk/core": patch\n---\n\nA fork change.\n'
  )
  const { status, stderr } = release("check")
  assert.equal(status, 1)
  assert.match(stderr, /\.changeset\/native\.md/)
})

test("the check fails when a changeset in a folder changed", () => {
  edit(
    ".changeset/pre/button-router-link.md",
    (text) => `${text}\nA fork change.\n`
  )
  const { status, stderr } = release("check")
  assert.equal(status, 1)
  assert.match(stderr, /\.changeset\/pre\/button-router-link\.md/)
})
