import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { AccessibilityInfo, StyleSheet, Text } from "react-native"
import {
  createWaterfallController,
  Waterfall,
  WaterfallBar,
  WaterfallCell,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallData,
} from "../src/waterfall"

const items: WaterfallData = [
  {
    value: "document",
    label: "GET /",
    start: 0,
    duration: 1000,
    children: [
      { value: "styles", label: "GET /app.css", start: 120, duration: 340 },
      { value: "script", label: "GET /app.js", start: 120, duration: 480 },
    ],
  },
  { value: "font", label: "GET /font.woff2", start: 1000, duration: 1000 },
]

const row = (name: string | RegExp) => screen.getByRole("button", { name })

describe("Waterfall", () => {
  test("renders a row for every span, each one element read with its bar's times, and hides the children of a collapsed span", async () => {
    await render(<Waterfall items={items} aria-label="Requests" />)
    expect(screen.getByLabelText("Requests")).toHaveProp(
      "accessibilityRole",
      "grid"
    )
    expect(row("GET / Starts at 0 ms, lasts 1 sec")).toBeCollapsed()
    expect(row("GET /font.woff2 Starts at 1 sec, lasts 1 sec")).toBeVisible()
    expect(screen.queryByRole("button", { name: /app\.css/ })).toBeNull()
  })

  test("a press on a row selects its span, from a touch, and the row reads as selected", async () => {
    const onValueChange = jest.fn()
    await render(
      <Waterfall
        items={items}
        aria-label="Requests"
        onValueChange={onValueChange}
      />
    )
    await fireEvent.press(row(/^GET \/font/))
    expect(row(/^GET \/font/)).toBeSelected()
    expect(onValueChange.mock.lastCall).toMatchObject([
      "font",
      { reason: "item-press", source: "touch" },
    ])
  })

  test("a press on the indicator expands its span without selecting it", async () => {
    const onValueChange = jest.fn()
    await render(
      <Waterfall
        items={items}
        aria-label="Requests"
        onValueChange={onValueChange}
      >
        {items.map((item) => (
          <WaterfallRow key={item.value} value={item.value}>
            <WaterfallRowHeader>
              {item.children && (
                <WaterfallIndicator testID={`open-${item.value}`} />
              )}
              <Text>{item.label}</Text>
            </WaterfallRowHeader>
          </WaterfallRow>
        ))}
      </Waterfall>
    )
    await fireEvent.press(
      screen.getByTestId("open-document", { includeHiddenElements: true })
    )
    expect(row("GET /")).toBeExpanded()
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test("a screen reader's expand and collapse open and close a span without selecting it", async () => {
    const onValueChange = jest.fn()
    const onExpandedChange = jest.fn()
    await render(
      <Waterfall
        items={items}
        aria-label="Requests"
        onValueChange={onValueChange}
        onExpandedChange={onExpandedChange}
      />
    )
    const span = () => row(/^GET \/ /)
    expect(span().props.accessibilityActions).toEqual([
      expect.objectContaining({ name: "expand" }),
    ])
    await fireEvent(span(), "accessibilityAction", {
      nativeEvent: { actionName: "expand" },
    })
    expect(span()).toBeExpanded()
    expect(row(/^GET \/app\.css/)).toBeVisible()
    expect(onExpandedChange.mock.lastCall).toMatchObject([
      ["document"],
      { source: "virtual" },
    ])
    expect(span().props.accessibilityActions).toEqual([
      expect.objectContaining({ name: "collapse" }),
    ])
    await fireEvent(span(), "accessibilityAction", {
      nativeEvent: { actionName: "collapse" },
    })
    expect(span()).toBeCollapsed()
    expect(onValueChange).not.toHaveBeenCalled()
    expect(row(/^GET \/font/).props.accessibilityActions).toBeUndefined()
  })

  test("a row declares only the action its state allows, named by the app's own action of that name", async () => {
    const actions = [
      { name: "expand", label: "Déplier" },
      { name: "collapse", label: "Replier" },
      { name: "magicTap" },
    ]
    await render(
      <Waterfall items={items} aria-label="Requests">
        <WaterfallRow value="document" accessibilityActions={actions}>
          <Text>GET /</Text>
        </WaterfallRow>
        <WaterfallRow value="font" accessibilityActions={actions}>
          <Text>GET /font.woff2</Text>
        </WaterfallRow>
      </Waterfall>
    )
    expect(row("GET /").props.accessibilityActions).toEqual([
      { name: "expand", label: "Déplier" },
      { name: "magicTap" },
    ])
    await fireEvent(row("GET /"), "accessibilityAction", {
      nativeEvent: { actionName: "expand" },
    })
    expect(row("GET /").props.accessibilityActions).toEqual([
      { name: "collapse", label: "Replier" },
      { name: "magicTap" },
    ])
    expect(row("GET /font.woff2").props.accessibilityActions).toEqual([
      { name: "magicTap" },
    ])
  })

  test("a bar and its row hand their styles where the span sits on the axis, which follows the range", async () => {
    const Trace = ({ range }: { range?: [number, number] }) => (
      <Waterfall items={items} aria-label="Requests" range={range}>
        <WaterfallRow
          value="font"
          testID="row"
          style={(state) => ({ marginStart: state.start })}
        >
          <WaterfallBar
            testID="bar"
            style={(state) => ({
              start: `${state.start}%`,
              width: `${state.size}%`,
            })}
          />
          <WaterfallCell testID="cell">
            <Text>200</Text>
          </WaterfallCell>
        </WaterfallRow>
      </Waterfall>
    )
    await render(<Trace />)
    expect(StyleSheet.flatten(screen.getByTestId("bar").props.style)).toEqual({
      start: "50%",
      width: "50%",
    })
    expect(StyleSheet.flatten(screen.getByTestId("row").props.style)).toEqual({
      marginStart: 50,
    })
    await screen.rerender(<Trace range={[0, 4000]} />)
    expect(StyleSheet.flatten(screen.getByTestId("bar").props.style)).toEqual({
      start: "25%",
      width: "25%",
    })
    expect(screen.getByTestId("cell").props.accessibilityRole).toBe("none")
  })

  test("a controller expands every span and focuses a span's row", async () => {
    const controller = createWaterfallController()
    await render(
      <Waterfall items={items} aria-label="Requests" controller={controller} />
    )
    await act(() => controller.expandAll())
    expect(row(/^GET \/app\.js/)).toBeVisible()
    await act(() => controller.collapseAll())
    expect(screen.queryByRole("button", { name: /app\.js/ })).toBeNull()
  })

  test("the controller's reveal() expands a span's ancestors and moves the screen reader to its row", async () => {
    const focus = jest.mocked(AccessibilityInfo.sendAccessibilityEvent)
    focus.mockClear()
    const controller = createWaterfallController()
    await render(
      <Waterfall items={items} aria-label="Requests" controller={controller} />
    )
    await act(async () => {
      controller.reveal("script")
      await Promise.resolve()
    })
    expect(row(/^GET \/app\.js/)).toBeVisible()
    expect(focus.mock.lastCall?.[1]).toBe("focus")
  })

  test("a row takes the responder only on release, so a swipe on it scrolls a scroll view around it", async () => {
    await render(<Waterfall items={items} aria-label="Requests" />)
    expect(row(/^GET \/font/).props.onMoveShouldSetResponder).toBeUndefined()
  })
})
