const { withMainApplication } = require("expo/config-plugins")

const flags = "com.facebook.react.internal.featureflags"

// React Native's Tab search inside a ScrollView looks for the next view
// below or after the focused one only among the ScrollView's own children,
// so two side by side at different heights trap Tab between them.
const override = `
    ReactNativeFeatureFlags.dangerouslyForceOverride(
      object : ReactNativeNewArchitectureFeatureFlagsDefaults() {
        override fun enableKeyEvents() = true
        override fun enableCustomFocusSearchOnClippedElementsAndroid() = false
      }
    )`

function overrideFlags(source) {
  if (source.includes("dangerouslyForceOverride")) {
    return source
  }
  const load = "loadReactNative(this)"
  if (!source.includes(load)) {
    throw new Error(`MainApplication.kt has no \`${load}\` to follow.`)
  }
  return source
    .replace(
      /^package .*$/m,
      (line) =>
        `${line}\n\nimport ${flags}.ReactNativeFeatureFlags\nimport ${flags}.ReactNativeNewArchitectureFeatureFlagsDefaults`
    )
    .replace(load, `${load}${override}`)
}

const withFeatureFlags = (config) =>
  withMainApplication(config, (next) => {
    next.modResults.contents = overrideFlags(next.modResults.contents)
    return next
  })

module.exports = withFeatureFlags
module.exports.overrideFlags = overrideFlags
