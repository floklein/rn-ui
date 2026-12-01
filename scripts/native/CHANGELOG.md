# Changelog

The changes to `@rn-ui-sdk/core`, `@rn-ui-sdk/react` and `@rn-ui-sdk/react-native`, which always share one version. Each release names the upstream `@ui-sdk` version it contains.

## 0.1.0

Contains upstream `@ui-sdk` 0.1.0-beta.2.

- `@rn-ui-sdk/react-native`, the React Native adapter: every component core exports renders on iOS and Android, from Accordion to Waterfall, with the same parts as `@rn-ui-sdk/react`. Options only the web has, like `name` and `form`, are left out.
- State reaches native styles through `style`, `className` and `children` as functions of the part's state and `interaction`.
- Popups render without portals through `OverlayHost`, and close with `onExit` once their exit animation ends.
- `@rn-ui-sdk/react-native/testing` checks a component against its pattern on iOS and Android.
- `@rn-ui-sdk/core` ships a second build, `dist/native`, behind the `react-native` export condition, so a native bundle loads no DOM code.
