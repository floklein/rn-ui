import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Platform } from "react-native"
import { nativeHost, setNativeHost } from "@ui-sdk/core/native"
import { tree } from "@ui-sdk/core/tree"
import {
  createTreeController,
  Tree,
  TreeItemCheckbox,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeProps,
} from "../src/tree"
import { checkCreation, checkDirection, checkPattern } from "../src/testing"
import { layOutIn } from "./fixtures/direction"

const os = Platform.OS as "ios" | "android"

function Files(props: TreeProps<any>) {
  return (
    <Tree aria-label="Files" testID="tree" {...props}>
      <TreeItem value="src">
        <TreeItemIndicator testID="src-indicator" />
        <TreeItemLabel>src</TreeItemLabel>
        <TreeGroup testID="src-group">
          <TreeItem value="src/index.ts">
            <TreeItemLabel>index.ts</TreeItemLabel>
          </TreeItem>
          <TreeItem value="src/lib">
            <TreeItemIndicator />
            <TreeItemLabel>lib</TreeItemLabel>
            <TreeGroup>
              <TreeItem value="src/lib/util.ts">
                <TreeItemLabel>util.ts</TreeItemLabel>
              </TreeItem>
            </TreeGroup>
          </TreeItem>
        </TreeGroup>
      </TreeItem>
      <TreeItem value="README.md" disabled>
        <TreeItemLabel>README.md</TreeItemLabel>
      </TreeItem>
    </Tree>
  )
}

const action = (actionName: string) => {
  let prevented = false
  return {
    nativeEvent: { actionName },
    preventDefault: () => (prevented = true),
    isDefaultPrevented: () => prevented,
  }
}
const item = (name: string) => screen.getByRole("button", { name })
const contains = (outer: { children: unknown[] }, inner: object): boolean =>
  outer.children.some(
    (child) =>
      child === inner ||
      (typeof child === "object" &&
        child !== null &&
        contains(child as { children: unknown[] }, inner))
  )

test("each item is its own button, with its group outside it", async () => {
  await render(<Files defaultExpanded={["src"]} />)
  const src = item("src")
  const index = item("index.ts")
  expect(src.props.accessibilityState).toMatchObject({ expanded: true })
  expect(index.props.accessibilityState?.expanded).toBeUndefined()
  expect(contains(src, index)).toBe(false)
})

test("a press on a branch selects it and shows its group, and a second hides it", async () => {
  const onValueChange = jest.fn()
  await render(<Files onValueChange={onValueChange} />)
  expect(screen.queryByRole("button", { name: "index.ts" })).toBeNull()
  await fireEvent.press(item("src"))
  expect(onValueChange).toHaveBeenCalledWith(
    "src",
    expect.objectContaining({ reason: "item-press" })
  )
  expect(item("src").props.accessibilityState).toMatchObject({
    expanded: true,
    selected: true,
  })
  expect(item("index.ts")).toBeTruthy()
  await fireEvent.press(item("src"))
  expect(screen.queryByRole("button", { name: "index.ts" })).toBeNull()
})

test("a press on the indicator expands without selecting", async () => {
  const onValueChange = jest.fn()
  const onExpandedChange = jest.fn()
  await render(
    <Files onValueChange={onValueChange} onExpandedChange={onExpandedChange} />
  )
  await fireEvent.press(
    screen.getByTestId("src-indicator", { includeHiddenElements: true })
  )
  expect(onExpandedChange).toHaveBeenCalledWith(
    ["src"],
    expect.objectContaining({ reason: "trigger-press" })
  )
  expect(onValueChange).not.toHaveBeenCalled()
  expect(item("index.ts")).toBeTruthy()
})

test("the indicator is hidden from screen readers and out of keyboard traversal", async () => {
  await render(<Files />)
  const indicator = screen.getByTestId("src-indicator", {
    includeHiddenElements: true,
  })
  expect(indicator).not.toBeVisible()
  expect(indicator.props.focusable).toBe(false)
})

test("a screen reader's expand and collapse act as the indicator, not a press", async () => {
  const onValueChange = jest.fn()
  await render(<Files expandOnPress={false} onValueChange={onValueChange} />)
  await fireEvent(item("src"), "accessibilityAction", action("expand"))
  expect(item("src").props.accessibilityState).toMatchObject({
    expanded: true,
  })
  expect(item("index.ts")).toBeTruthy()
  await fireEvent(item("src"), "accessibilityAction", action("collapse"))
  expect(item("src").props.accessibilityState).toMatchObject({
    expanded: false,
  })
  expect(onValueChange).not.toHaveBeenCalled()
})

test("on Android a branch offers expand, then collapse", async () => {
  await render(<Files />)
  if (os !== "android") {
    return
  }
  expect(item("src").props.accessibilityActions).toEqual([{ name: "expand" }])
  await fireEvent.press(item("src"))
  expect(item("src").props.accessibilityActions).toEqual([{ name: "collapse" }])
})

test("keyboard focus on an item reports it to onHighlight and keeps the tab stop there", async () => {
  const onHighlight = jest.fn()
  const controller = createTreeController()
  const host = nativeHost()!
  const focus = jest.fn()
  setNativeHost({ ...host, focus })
  try {
    await render(
      <Files
        defaultExpanded={["src"]}
        onHighlight={onHighlight}
        controller={controller}
      />
    )
    await fireEvent(item("index.ts"), "focus")
    expect(onHighlight).toHaveBeenLastCalledWith(
      "src/index.ts",
      expect.objectContaining({ index: 1 })
    )
    await act(() => controller.focus())
    expect(focus).toHaveBeenLastCalledWith(
      expect.objectContaining({ slot: "item", key: "src/index.ts" })
    )
  } finally {
    setNativeHost(host)
  }
})

test("a controller expands, selects and reveals items", async () => {
  const controller = createTreeController()
  await render(<Files controller={controller} />)
  await act(() => controller.expandAll())
  expect(item("util.ts")).toBeTruthy()
  await act(() => controller.setValue("src/lib/util.ts"))
  expect(item("util.ts").props.accessibilityState).toMatchObject({
    selected: true,
  })
  await act(() => controller.collapseAll())
  expect(screen.queryByRole("button", { name: "util.ts" })).toBeNull()
})

test("a disabled item reads as disabled and a press doesn't select it", async () => {
  const onValueChange = jest.fn()
  await render(<Files onValueChange={onValueChange} />)
  expect(item("README.md").props.accessibilityState).toMatchObject({
    disabled: true,
  })
  await fireEvent.press(item("README.md"))
  expect(onValueChange).not.toHaveBeenCalled()
})

test("the current page's item reads as selected without a selection", async () => {
  await render(
    <Tree
      aria-label="Pages"
      mode="none"
      current="guides/setup"
      items={[
        {
          value: "guides",
          label: "Guides",
          children: [{ value: "guides/setup", label: "Setup" }],
        },
      ]}
    />
  )
  expect(item("Setup").props.accessibilityState).toMatchObject({
    selected: true,
  })
  expect(item("Guides").props.accessibilityState).toMatchObject({
    expanded: true,
  })
})

test("with checkable, the checkbox checks a branch and everything in it", async () => {
  const onCheckedChange = jest.fn()
  await render(
    <Tree
      aria-label="Files"
      mode="none"
      checkable
      defaultExpanded={["src"]}
      onCheckedChange={onCheckedChange}
    >
      <TreeItem value="src">
        <TreeItemCheckbox testID="src-check" />
        <TreeItemLabel>src</TreeItemLabel>
        <TreeGroup>
          <TreeItem value="a">
            <TreeItemCheckbox testID="a-check" />
            <TreeItemLabel>a.ts</TreeItemLabel>
          </TreeItem>
          <TreeItem value="b">
            <TreeItemCheckbox />
            <TreeItemLabel>b.ts</TreeItemLabel>
          </TreeItem>
        </TreeGroup>
      </TreeItem>
    </Tree>
  )
  await fireEvent.press(
    screen.getByTestId("a-check", { includeHiddenElements: true })
  )
  expect(item("src").props.accessibilityState).toMatchObject({
    checked: "mixed",
  })
  await fireEvent.press(
    screen.getByTestId("src-check", { includeHiddenElements: true })
  )
  expect(onCheckedChange).toHaveBeenLastCalledWith(
    ["a", "b"],
    expect.anything()
  )
  expect(item("b.ts").props.accessibilityState).toMatchObject({
    checked: true,
  })
})

test("data items and paths render their items, branches first collapsed", async () => {
  await render(
    <Tree
      aria-label="Files"
      items={[
        {
          value: "docs",
          label: "docs",
          children: [{ value: "docs/intro.md", label: "intro.md" }],
        },
        { value: "notes.txt", label: "notes.txt", disabled: true },
      ]}
    />
  )
  expect(item("docs").props.accessibilityState).toMatchObject({
    expanded: false,
  })
  await fireEvent.press(item("docs"))
  expect(item("intro.md")).toBeTruthy()
  expect(item("notes.txt").props.accessibilityState).toMatchObject({
    disabled: true,
  })
  await screen.unmount()
  await render(
    <Tree aria-label="Files" paths={["src/index.ts", "README.md"]} />
  )
  expect(item("src").props.accessibilityState).toMatchObject({
    expanded: false,
  })
  expect(item("README.md")).toBeTruthy()
})

test("an action that returns a Promise marks its item busy until it settles", async () => {
  let settle = () => {}
  await render(
    <Files
      onAction={() => new Promise<void>((resolve) => (settle = resolve))}
    />
  )
  await fireEvent.press(item("src"))
  expect(item("src").props.accessibilityState).toMatchObject({ busy: true })
  await act(async () => settle())
  expect(item("src").props.accessibilityState?.busy).toBeFalsy()
})

test("passes the tree pattern", async () => {
  await render(<Files />)
  await expect(
    checkPattern(screen.container, "tree", { os, act })
  ).resolves.toBeUndefined()
})

test("with expandOnPress off, passes the tree pattern on Android, where TalkBack expands, and fails it on iOS", async () => {
  await render(<Files expandOnPress={false} />)
  const check = checkPattern(screen.container, "tree", { os, act })
  if (os === "android") {
    await expect(check).resolves.toBeUndefined()
  } else {
    await expect(check).rejects.toThrow("stays collapsed after the activate")
  }
})

test("passes the tree pattern with several selectable", async () => {
  await render(<Files mode="multiple" defaultValue={[]} />)
  await expect(
    checkPattern(screen.container, "tree", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the tree pattern from data, with checkboxes", async () => {
  await render(
    <Tree
      aria-label="Files"
      mode="none"
      checkable
      items={[
        {
          value: "src",
          label: "src",
          children: [{ value: "src/index.ts", label: "index.ts" }],
        },
        { value: "README.md", label: "README.md" },
      ]}
    />
  )
  await expect(
    checkPattern(screen.container, "tree", { os, act })
  ).resolves.toBeUndefined()
})

test("passes the direction check", async () => {
  await expect(
    checkDirection(
      async (direction) => {
        layOutIn(direction)
        await render(<Files defaultExpanded={["src"]} />)
        return screen.container
      },
      { os, act }
    )
  ).resolves.toBeUndefined()
})

test("is created and destroyed with no host api", () => {
  const props = {
    item: { value: "src" },
    label: { value: "src" },
    indicator: { value: "src" },
    checkbox: { value: "src" },
    group: { value: "src" },
  }
  expect(() =>
    checkCreation(tree, { defaultExpanded: ["src"] }, props)
  ).not.toThrow()
  expect(() =>
    checkCreation(
      tree,
      {
        mode: "none",
        checkable: true,
        items: [{ value: "src", label: "src" }],
      },
      props
    )
  ).not.toThrow()
})
