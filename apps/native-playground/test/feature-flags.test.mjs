import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { test } from "node:test"

const require = createRequire(import.meta.url)
const { overrideFlags } = require("../plugins/feature-flags.js")

const generated = `package dev.uisdk.nativeplayground

import android.app.Application

class MainApplication : Application(), ReactApplication {
  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }
}
`

test("turns on key events and turns off the scroll view's own Tab search, after React Native loads", () => {
  const source = overrideFlags(generated)
  assert.match(
    source,
    /^import com\.facebook\.react\.internal\.featureflags\.ReactNativeFeatureFlags$/m
  )
  assert.match(
    source,
    /^import com\.facebook\.react\.internal\.featureflags\.ReactNativeNewArchitectureFeatureFlagsDefaults$/m
  )
  const loaded = source.indexOf("loadReactNative(this)")
  const override = source.indexOf("dangerouslyForceOverride")
  assert.ok(loaded > 0 && override > loaded)
  assert.match(source, /override fun enableKeyEvents\(\) = true/)
  assert.match(
    source,
    /override fun enableCustomFocusSearchOnClippedElementsAndroid\(\) = false/
  )
})

test("leaves a file it already changed as it is", () => {
  const once = overrideFlags(generated)
  assert.equal(overrideFlags(once), once)
})

test("fails when the generated file no longer loads React Native the way it expects", () => {
  assert.throws(() => overrideFlags("class MainApplication"), /loadReactNative/)
})
