# React Native expert: knowledge

What the React Native expert knows. Part 1 is React Native itself, part 2 is how `@ui-sdk/react-native` is built, part 3 is the checklist a review walks. Pinned to the versions the repo installs: React Native 0.88.1 with the New Architecture, Expo SDK 58, React 19.3.0 in the playground (`packages/react-native` peers `react >=19`, `react-native >=0.88`). The research behind part 1 is `docs/research/rn-accessibility-focus-keyboards.md` on the `research/rn-accessibility-focus-keyboards` branch, read against React Native's source at `v0.88.1`. When React Native changes, update this file and the date.

Last checked: 2026-12-04, against `packages/react-native`, `node_modules/react-native` 0.88.1 and `react-native-gesture-handler` 3.3.

## 1. React Native, as it behaves

### Accessibility props

- `View` rewrites `aria-label`, `aria-labelledby`, `aria-live`, `aria-hidden`, the `aria-*` states and values and `id` into `accessibility*` props and `nativeID` in JavaScript. `role` goes to native beside `accessibilityRole` and wins when both are set, so a `role` with no native mapping removes a working `accessibilityRole`.
- `aria-modal` does nothing on a `View` in 0.88: only `Pressable` maps it. Use `accessibilityViewIsModal`. iOS only; Android isolates with a `Modal` or `importantForAccessibility="no-hide-descendants"` on siblings.
- The `Role` type lacks `listbox`, `menuitemcheckbox`, `menuitemradio`, `gridcell`, `textbox` and `search`; an unknown string logs an error and becomes no role.
- iOS turns a role into traits. Only `button`, `link`, `image`, `header`, `search`, `adjustable`, `switch`, `tabbar`, `summary`, `progressbar`, `text`, `keyboardkey`, `imagebutton` and `togglebutton` give one. `togglebutton` gives the Button trait, like `button`, and its checked state is spoken as checked or unchecked from the value. Checkbox and radio are spoken as words React Native writes into the value. `expanded: false` says nothing in 0.88. A range value is read as `now / (max - min)`, so pass `text` when `min` isn't 0.
- Under XCUITest, every element inside a view with the TabBar trait (`tabbar`) is typed `XCUIElementTypeButton`, even a `Text`, which keeps `traits="StaticText"`. Appium specs read the traits there, not the type (`tests/native/device.ts`).
- Android writes `accessibilityValue.text` into the view's description, after the label, and rewrites it only from a value map that has `text` (`BaseViewManager.setAccessibilityValue`); an empty string clears it, and the delegate then describes the view by the text inside it (`ReactAccessibilityDelegate.getTalkbackDescription`). `progressbar` gives no Android class, and its `RangeInfo` takes `min`, `now` and `max` as integers.
- Android turns a role into a class name TalkBack knows (button, check box, radio button, switch, seek bar, ...) or a role description, like "Tab" and "Tab List" for `tab` and `tablist` (`ReactAccessibilityDelegate.kt`). `dialog`, `option`, `tabpanel`, `group`, `tooltip`, `tree`, `listitem` and `separator` map to nothing. `separator` is in the `Role` type but gives no iOS trait either (`RCTViewManager.m`), so no screen reader hears a separator. `expanded` adds the expand or collapse action, which is how TalkBack knows the state.
- `accessibilityActions` with `onAccessibilityAction` is the only way to do anything but activate: `increment`/`decrement` (Adjustable on iOS, scroll actions on Android), `expand`/`collapse` (Android only), `escape` (iOS only, the two-finger scrub), `magicTap` (iOS only), `longpress` (Android only), and custom actions with a `label`.
- No relationships: no `aria-controls`, `describedby`, `activedescendant`, `owns`, `haspopup`, `posinset`, `setsize`. `aria-labelledby` is Android only, one id.
- No current state: the adapter turns `aria-current="page"` into `selected` unless `aria-selected` is set (ticket 87). `list` becomes `android.widget.AbsListView` with no collection info (`ReactAccessibilityDelegate.kt`) and gives no iOS trait (`RCTViewManager.m`).
- Live regions are Android only, but the adapter doesn't use them: `useLiveText` announces a live part's new text on both OSes, never its text at mount. TalkBack read Android's live region again on every mount and placement pass (ticket 157). Android 16 (API 36) deprecates `announceForAccessibility`, which this now relies on; it still speaks on TalkBack 16.
- Hermes's `Intl` has no `Intl.Locale` and no `DateTimeFormat#formatRange` (seen on iOS 27.3, ticket 102): core's date twins work around both.
- Android writes `busy` and `checked: "mixed"` into the view's `contentDescription` with `accessibilityLabel`, and an `expanded` state rewrites it (`BaseViewManager.updateViewContentDescription`). With no label that hides the text inside the view ("Busy" instead of "Save"), and the description is rewritten only from a state that names one of those keys, and never cleared when nothing is left to write.
- `announceForAccessibilityWithOptions`'s `queue` is iOS only; Android calls `announceForAccessibility`.

### Focus and keyboards

- Accessibility focus can be moved with `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')` but never observed: nothing tells JavaScript where the screen reader is.
- A `View` receives no key events in a stable build on either platform; `onKeyDown`, `onKeyUp` and `ref.focus()` on a `View` sit behind native feature flags that are off.
- Android: hardware-keyboard focus traversal (Tab, arrows) over focusable views, `onFocus`/`onBlur` on `Pressable`, Enter or Space clicks the focused view. `tabIndex={-1}` sets `focusable={false}`, which takes a view out of traversal only when it isn't `accessible`: `accessible` sets `isFocusable` (`ReactViewManager.setAccessible`). A disabled `accessibilityState` calls `setEnabled(false)`, and Android's focus search skips a disabled view. Removing the state re-enables the view but keeps the old state tag TalkBack reads (`BaseViewManager.java:363-366`); `Pressable` always sends a state, `View`, `Text` and `TextInput` don't.
- `accessible` on a `View` makes it a hardware-keyboard Tab stop on Android (`ReactViewManager` sets `isFocusable` from it) and a Full Keyboard Access stop on iOS, even with no role (ticket 116).
- iOS: Full Keyboard Access traverses accessible elements with Tab and activates with Space; `Pressable` gets no focus events from it. `tab` is one of the roles `RCTViewComponentView` counts as interactive, so a tab is a stop although it gets no trait.
- Android: `secureTextEntry={false}` gives a plain text field; `keyboardType="visible-password"` is the visible-password input type. An explicit `accessibilityState.disabled: false` calls `setEnabled(true)`, which undoes `editable={false}` on a `TextInput`.
- `TextInput` selection: `onChange` always comes before `onSelectionChange`. The `selection` prop is re-sent whenever it differs from the last native report (`useTextInputStateSynchronization`). iOS applies a JS selection with `notifyDelegate:NO`, so it's never reported back; Android's `ReactTextSelectionWatcher` drops a report equal to the last one it sent, and does report a selection set from JS. An adapter that tracks the caret keeps the selection it wrote itself: after one, iOS reports only the keystroke's caret (ticket 91), in the same batch as the change, so clearing `selection` on that report sends the write with `-1,-1` (#149). iOS draws selection handles whatever `selectionColor` says; only opacity hides them (above 0.01, or UIKit stops hit-testing the view and VoiceOver skips it).
- On iOS a `TextInput`'s accessibility element is its backed `UITextField` (`RCTTextInputComponentView.mm`), so `accessibilityActions` (increment, decrement, custom) declared on a `TextInput` never reach VoiceOver; Android honors them. `onKeyPress` comes before the text change on iOS, and before or after it on Android (an IME's batch edit sends the key at `endBatchEdit`); Android's hardware keys never reach it.
- `inputMode` wins over `keyboardType` (`TextInput.js`), and `inputMode="numeric"` is `number-pad`: on Android `TYPE_CLASS_NUMBER` with no sign or decimal flag, where `keyboardType="numeric"` sets both. After `onChange`, `TextInput` re-renders itself and writes the JS `value` back with the `selection` prop of that render, or `-1,-1` (ticket 105).
- iOS (`keyboardInputShouldDelete`) and Android's soft keyboard (`deleteSurroundingText`, `KEYCODE_DEL`) report Backspace through `onKeyPress` even when the field is empty; Android's hardware keys don't. Android reports the key after the text change, iOS before.
- Hermes on iOS has no `Intl.NumberFormat.prototype.formatToParts` (ticket 105; core's parser goes through the `number-parts` twin).
- `Pressable` reports `pressed` to a style function. Hover reaches JavaScript only once the app turns on W3C pointer events (`RCTSetDispatchW3CPointerEvents(YES)` on iOS, `ReactFeatureFlags.dispatchPointerEvents` on Android; both off by default): then a view's `onPointerEnter`/`onPointerLeave` fire, with `pointerType`. `onHoverIn`/`onHoverOut` are dead on iOS and Android unless `shouldPressibilityUseW3CPointerEventsForHover` is also on, and then Pressability's pointer handlers replace the view's own and drop `pointerType`, so `usePart` tracks `hovered` through `onPointerEnter`/`onPointerLeave` and skips touch (#98). Pressability reads only `Pressable`'s own `disabled` prop: `accessibilityState.disabled` or `aria-disabled` dims it for screen readers (and disables the view on Android) but it still takes touches and reports `pressed`. `usePart` passes `disabled` to a pressed part whose translated state is disabled (#126). A part that turns disabled while held still runs `onPress` on release, and plays Android's click sound; `onPressOut` still resets the press.

### Accessibility actions on Android

- `ReactAccessibilityDelegate.kt` (0.88): a view with `accessibilityState.expanded` is offered `ACTION_EXPAND` or `ACTION_COLLAPSE` from its native tag, and performing either flips that tag first. Only declared `accessibilityActions` reach JS, and `accessibilityActionsMap` only grows, so once a view has declared both, a stale node can send `expand` to an expanded part: read the state when the action arrives. Declaring `activate` replaces the click with an event, so `onPress` no longer fires.

### Direction

- `Image` makes itself `accessible` for any `alt` (`Image.ios.js`, `Image.android.js`), and on iOS `aria-hidden` on an `Image` needs `accessible={false}`, since `accessibilityElementsHidden` isn't enough. On Android `Image`'s `accessible` is the view's `isFocusable`, a Tab stop. Jest's `Image` mock skips all of it: unmock `react-native/Libraries/Image/Image` to test it.
- `I18nManager.isRTL` is app wide and fixed at startup; changing it needs a reload. Flexbox `start`/`end` and `row` follow it.
- With `doLeftAndRightSwapInRTL`, on by default on both OSes, the `left` and `right` styles (position, margin, padding, border) mean start and end when the app runs right to left, while `onLayout` reports a physical `x` (`YogaLayoutableShadowNode.cpp`).
- In Jest, `jest.replaceProperty(I18nManager, "isRTL", …)` flips everything ui-sdk reads, since the native host reads it live; `getConstants().isRTL` stays `false`. Jest has no Yoga, so fake the layout a device reports: right to left, a row's overflowing children sit at negative `x`.

### Layout

- Yoga never lets a flex basis go below a child's padding plus border (`yoga/algorithm/CalculateLayout.cpp`, `maxOrDefined(resolvedFlexBasis, paddingAndBorder)`), so `flexBasis: 0` with `flexGrow` shares hands out padding first and the shares only split what's left.
- On an iOS device (React Native 0.88, Fabric) Resizable's panels with a `flexBasis`, as a percentage or in points, with `flexGrow: 0` laid out at their padding while Jest showed the style; a `width` or `height` in points from a measured layout works (#112). Prove a layout on a device with `device.rect`, not only in Jest.
- `getBoundingClientRect` equals `measureInWindow` (viewport offset included). Android's viewport offset leaves out the status bar unless edge-to-edge is on, while a `statusBarTranslucent` Modal's `pageX`/`pageY` count from the screen origin (#96).

### React on native

- Same rules of React as the web: pure render, effects only sync with the outside, StrictMode double-invokes initializers and effects. There is no server rendering and no `document`.
- Metro resolves `.native.ts` over `.ts`, and the `react-native` export condition. Expo's resolver dedupes `react` and `react-native` to the app's copy.

- **Gesture Handler 3.3 on Android records a box-none `GestureDetector`'s handlers for any touch inside its single child's bounds**, even when no view takes it (`GestureHandlerOrchestrator.kt`, the `BOX_NONE` branch). A detector around a full-screen view gets every touch on screen; iOS attaches the recognizer to the detector view and follows UIKit hit testing. On iOS its detector node throws `bad_optional_access` in `layout` (`previousLayoutMetrics_.value()`) when it wraps the drawer content directly (still in 3.5.0).
- **A pressable `Text` with no role is a link.** `Text.js` `shouldUseLinkRole` gives it the link role: a link span on Android (`TextLayoutManager`, TalkBack "Link"), the Link trait on iOS. Pass a role to avoid it.
- **Android hit-tests transparent views; iOS doesn't.** iOS's `RCTViewComponentView` `hitTest:` skips a view under 0.01 alpha; Android's `TouchTargetHelper.kt` never reads opacity, only `pointerEvents` and bounds. A full-screen view at opacity 0 eats every touch on Android only, as a closed non-modal sheet's `SheetRoot` did (#124): render such chrome only while `mounted`.
- **`Image`'s `onLoad` size is the decoded bitmap.** iOS shrinks it to the view's pixel size (`RCTDecodeImageWithData`), Android to the view's size for local URIs under `resizeMethod="auto"`. `Image.getSize` returns the file's pixels, with EXIF orientation applied on iOS.

## 2. How `@ui-sdk/react-native` is built

- **The seam** (ADR 0001): a part reads its slot's declarative fields (`attrs`, `state`, `present`, `focus`) and delivers `press`. It never runs `bind`, `asleep`, `connect` or the `on` handlers. Native behavior lives in core's twins (`*.native.ts`, with a compile-time `Twin<>` check) and native behavior files, never in the adapter. Core never imports `react-native`.
- A part's `el` and its press `event` are undefined on native, so a branch on either in a core `press` handler (Pagination's `opensElsewhere`, `keepFocus`) does nothing there.
- **`createParts(primitive, hosts, behavior?)`** in `src/use-primitive.tsx` makes `Root` and one component per slot given a host, named in Pascal case, and runs `behavior`, the primitive's native behavior from `@ui-sdk/core/native`, while its parts are mounted; `usePrimitive` and `usePart` are the hand-written path. Same names and argument order as `@ui-sdk/react`, with a host component where React takes a tag.
- **Translation** is in one place, `src/accessibility.ts` (`toNativeProps(attrs, os)`): core's ARIA in, `accessibility*` props out, never `role` or `aria-*`. A user's `role`/`aria-*` go through it too, merged with core's in `ariaOf` as `@ui-sdk/react` merges them: core's value wins where it has one, the user's stands where core's is `undefined`, and `yieldToAuthor`'s names are the user's (#128). A role with no native counterpart falls back to the button role of `type="button"`. A user's `accessibility*` props win field by field (`mergeAccessibility`). A separator with `aria-valuenow` (a window splitter, Resizable's handle) becomes an accessible `adjustable` with its value as an `Intl` percent text.
- **Styling**: `style`, `className` and `children` may be functions of `(state, interaction)`; `render` is an element or `(props, state, interaction)`. Styles merge as arrays, never flattened (`mergeProps` in `src/render-element.ts`). No `data-*`, no `dataSet`: every data attribute and CSS variable core writes is a state field.
- **Host interface**: `NativeHost` in core (`foundation/kernel/native-host.ts`) is implemented by `src/native-host.ts`, which maps parts to mounted views in a `WeakMap` filled by each part's ref.
- **Source**: a press reports `touch`, and `virtual` while a screen reader runs (`pressSource`).
- **Tests**: Jest with React Native Testing Library 14, two projects (ios, android) running every test; `render`, `fireEvent`, `act` and `rerender` are async. The playground, `apps/native-playground`, generates its screens from `examples/components/*/react-native/*.tsx`.
- **Docs**: `apps/docs/content/docs/react-native/`. Examples show as code only. A Part State table (`<PartStateTable>`) replaces the data attribute and CSS variable tables.

## 3. Review checklist

- Does any adapter file grow a listener, a focus call, an `aria-*` attribute or a rule? Behavior belongs in core: a twin or a native behavior file.
- Does every attribute core emits for this slot have a row in `toNativeProps`, for both OSes? Does a role core emits map to something each screen reader announces, or is the gap recorded?
- Does a part forward `role` or `aria-*` to a host? It must not.
- Would a `role` override a working `accessibilityRole`?
- Is a style flattened or spread instead of merged as an array? Does a host ever receive a function?
- Does a value only the web needs (`name`, `form`, `container`, `tabindex="-1"`) reach a host?
- Is focus requested once the view is mounted, and never assumed observed?
- Does something rely on a key event on a `View`, or on hover existing?
- Does it hold in StrictMode: an instance kept only at commit, nothing registered by a thrown-away initializer?
- Is the same behavior on iOS and Android, unless an accessibility API forces a difference, and is that difference tested in the right Jest project?
- Does a new example, docs page or playground screen follow the other frameworks' names?
