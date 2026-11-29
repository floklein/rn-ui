import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

jest.setTimeout(60_000)

const repo = path.join(__dirname, "../../..")
const probe = (nodeArgs: string[] = []) =>
  spawnSync(
    process.execPath,
    [...nodeArgs, path.join(repo, "scripts/probe-no-document.mjs")],
    { encoding: "utf8" }
  )

describe("the no-document probe", () => {
  test("lists the press throws of core as native resolves it, each against its component, and none for switch, input, password input, field, otp input, number input, date input, time input, autocomplete, combobox, command, token input, trigger menu or tree", () => {
    const { status, stdout } = probe()
    const throws = stdout
      .split("\n")
      .filter((line) => line.includes(" throws "))
      .map((line) => line.replace(/ throws .*/, ""))
    expect(throws).toEqual([])
    expect(stdout).not.toMatch(/^switch/m)
    expect(stdout).not.toMatch(/^input/m)
    expect(stdout).not.toMatch(/^password-input/m)
    expect(stdout).not.toMatch(/^otp-input/m)
    expect(stdout).not.toMatch(/^number-input/m)
    expect(stdout).not.toMatch(/^date-input/m)
    expect(stdout).not.toMatch(/^time-input/m)
    expect(stdout).not.toMatch(/^autocomplete.* throws /m)
    expect(stdout).not.toMatch(/^combobox.* throws /m)
    expect(stdout).not.toMatch(/^command.* throws /m)
    expect(stdout).not.toMatch(/^token-input/m)
    expect(stdout).not.toMatch(/^trigger-menu.* throws /m)
    expect(stdout).not.toMatch(/^field/m)
    expect(stdout).not.toMatch(/^tree.* throws /m)
    expect(status).toBe(0)
  })

  test("fails on a throw in a component that isn't pending", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "native-probe-"))
    const missing = path.join(dir, "missing.mjs")
    writeFileSync(
      missing,
      'Object.defineProperty(globalThis, "ResizeObserver", { get() { throw new ReferenceError("ResizeObserver is not defined") } })'
    )
    const { status, stdout } = probe(["--import", missing])
    rmSync(dir, { recursive: true, force: true })
    expect(stdout).toContain(
      "navigation-menu: navigationMenu create throws ReferenceError: ResizeObserver is not defined"
    )
    expect(status).toBe(1)
  })
})
