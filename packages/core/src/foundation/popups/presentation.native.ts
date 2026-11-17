import { dev, warn } from "#dev"
import type { Store } from "../kernel/store"
import type { Twin } from "../kernel/twin"
import type { SnapPoint } from "../motion/snap-points"
import type { createDismissal } from "./dismissal"
import { sheets } from "./native-sheet"
import type { Popup } from "./popup"
import type * as Mirrored from "./presentation"
import type * as Native from "./presentation.native"

type PresentationSetting<Default extends string> =
  Mirrored.PresentationSetting<Default>
type SheetConfig = Mirrored.SheetConfig

/**
 * A popup's presentation on the native host. The sheet is there only once
 * the app imports the sheet entry, which also says whether the screen is
 * phone-sized for `"auto"`. The content's native behavior presents it.
 */
function createPresentation<Default extends string>(
  store: Store<{ open: boolean; presentation: Default | "sheet" }>,
  layer: () => Popup,
  setting: () => PresentationSetting<Default> | undefined,
  fallback: Default,
  _dismissal?: Pick<ReturnType<typeof createDismissal>, "sheet">
) {
  let warned = false
  const resolve = () => {
    const value = setting()
    if (value === "sheet" && !sheets.present) {
      if (dev && !warned) {
        warned = true
        warn(
          'presentation="sheet" needs the sheet entry: import "@ui-sdk/react-native/sheet" once in the app. Until then it presents its own way.'
        )
      }
      return fallback
    }
    const phone = value === "auto" && !!sheets.phone?.()
    return value === "sheet" || phone ? "sheet" : fallback
  }
  const open = () => store.set({ presentation: resolve() })
  // An initial open never reaches `open()`, and no hydration waits for `"auto"`.
  if (setting() === "sheet" || setting() === "auto") {
    open()
  }
  return {
    open,
    resolve,
    bind: (el: HTMLElement, config: SheetConfig) => layer().bind(el, config),
  }
}

const sheetModal = <Setting>(
  presentation: string,
  setting: Setting | undefined,
  fallback: Setting
) => setting ?? (presentation === "sheet" ? true : fallback)

const sheetSnapPoints: SnapPoint[] = [0.5, 1]

// The input of a list presented as a sheet is the adapter's on the native host.
function bindSheetInput(
  _el: HTMLElement,
  _link: Parameters<typeof Mirrored.bindSheetInput>[1]
) {
  return () => {}
}

true satisfies Twin<typeof Mirrored, typeof Native>

export {
  bindSheetInput,
  createPresentation,
  type PresentationSetting,
  type SheetConfig,
  sheetModal,
  sheetSnapPoints,
}
