# React Native

`@ui-sdk/react-native` renders the same components as `@ui-sdk/react` on iOS and Android, with the same names, parts, options, state and callbacks, drawn from `react-native` views. Every path in SKILL.md holds, but where it names the DOM, CSS, a browser or Vitest, this file wins.

## Setup

- Install `@ui-sdk/react-native` and `@ui-sdk/core`, its peer. It needs React Native 0.88 and React 19 or newer, like Expo SDK 58, and no native module of its own. Drawer and `@ui-sdk/react-native/sheet` need `react-native-gesture-handler`, with its `GestureHandlerRootView` at the root.
- Read `docs/differences-from-the-web.md` beside `llms.txt`.
- Wrap the app in `OverlayHost` from `@ui-sdk/react-native/overlays`, below the providers your popups read, and pass it the safe-area insets. A modal popup renders in a `Modal`; a non-modal popup, a toast or a `confirm()` question renders in the topmost host. Your own `Modal`, or a screen your navigator presents modally, needs an `OverlayHost` inside it.

## Parts

- Each part renders a `react-native` host: `Pressable` for a part you press, `TextInput` for a text field, `Text` for a part whose content is text, `View` otherwise. Text inside a `View` or `Pressable` part goes in a `Text` you write.
- Pass React Native's props, like `onPress` and `testID`. `render` gets native props with accessibility in `accessibility*` names, never `role` or `aria-*`.
- Parts write no data attributes or CSS variables. `style`, `className` and `children` take `(state, interaction) => ...`, and styles merge as arrays. `web.css`, `@layer ui-sdk` and [styles.md](styles.md) don't apply.
- `interaction` is `{ pressed, hovered, focused }`. `focused` follows keyboard focus on Android only, except on a text field being edited, and `hovered` needs React Native's pointer events turned on.
- A part that animates out takes `onExit(done)` and stays mounted, taking no touches, until you call `done` or two seconds pass.

## What's different

- **Names come from plain text.** A label or a title names its control only when its children are strings or numbers. With an icon or a nested `Text`, pass `aria-label` to the control.
- **No keyboard patterns.** There are no arrow keys, Home, End, typeahead, shortcuts or keyboard focus trap: each item is its own element, reached by swiping. Don't test keys.
- **No forms.** No `name`, `form`, submit, reset or hidden input. Read values from callbacks or controllers. A Field is invalid only when you pass `invalid`. Enter submits nothing: an `Input` reports it through `onSubmitEditing`.
- **One direction for the app**, from `I18nManager`.
- **Check color on a simulator or an emulator.**

## Build a component

Follow [create-component.md](create-component.md) with `createParts(primitive, hosts, behavior)` from `@ui-sdk/react-native/primitive`, like `createParts(playlist, { root: View, track: Pressable })`. Activation goes in `press`, which runs on a tap and on a screen reader's activate. A slot's `bind`, `on`, `connect` and `asleep` never run on native. What they do goes in `behavior`, one function per slot that runs while its part is mounted and returns its cleanup. `@ui-sdk/core/native` exports ours, like `toggleNative`, `bindReorderItem` for drags and `pressTrigger` for a popup's trigger.

## Agents

`createAgent` comes from `@ui-sdk/react-native/agent`. There's no WebMCP and no transport, and `registerTools` does nothing: the app calls `agent.snapshot()`, `agent.act()` and `agent.query()`, and passes `agentTools` to its model. `AgentRegion` marks a region that isn't a part, like a screen your navigator keeps mounted.

## Test it

Use Jest with React Native Testing Library, not jsdom, and write the agent test from [agent-ready.md](agent-ready.md) with it. `@ui-sdk/react-native/testing` performs a screen reader's accessibility actions where the web check presses keys:

```tsx
import { checkPattern, type OS } from "@ui-sdk/react-native/testing"
import { act, render, screen } from "@testing-library/react-native"
import { Platform } from "react-native"

await render(<Fruit />)
await checkPattern(screen.container, "listbox", { os: Platform.OS as OS, act })
```

- The actions differ by OS, so run every test twice: two Jest projects from `@react-native/jest-preset`, with `haste.defaultPlatform` set to `"ios"` and `"android"`.
- `checkDirection(render, { os, act })` stands in for the web's: `render(direction)` renders in that direction itself, like with `jest.replaceProperty(I18nManager, "isRTL", direction === "rtl")`, and returns `screen.container`.
- `checkCreation(primitive, options)` stands in for `checkServer`.
- Mark a known bug with Jest's `test.failing`.
- Check focus, popups and drags on a simulator or an emulator.
