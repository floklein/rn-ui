import { nativeElement } from "../kernel/native-element"
import type { Part } from "../kernel/primitive-types"
import type { SnapPoint } from "../motion/snap-points"
import type { Layer } from "../platform/layers"
import type { PopupCore } from "./create-popup"
import type { createDismissal } from "./dismissal"
import { sheets } from "./native-sheet"
import type { SheetConfig } from "./presentation"
import { attachSheet, parentSheet, sheetLayers } from "./sheet"

// A popup whose preset has `dismissal` carries it beside the core.
type Dismissable = {
  dismissal?: Pick<ReturnType<typeof createDismissal>, "sheet">
}

// As the DOM host's `showSheet`: the popup keeps its layer, focus and
// dismissal, and the sheet adds the motion and the swipe that dismisses.
function present(
  part: Part,
  core: Pick<PopupCore, "popup" | "rules">,
  layer: Layer
) {
  const el = nativeElement(part)
  const { popup } = core
  const config: SheetConfig = {
    ...(core as Dismissable).dismissal?.sheet,
    ...(core.rules?.bind?.() as SheetConfig | undefined),
  }
  let rest: SnapPoint | null = null
  const stackedOn = parentSheet(layer)
  const sheet = attachSheet(el, {
    host: el,
    snapPoints: () => config.snapPoints ?? ["content"],
    snapPoint: () => rest,
    dismissible: config.dismissible,
    onDismissAttempt: config.onDismissAttempt,
    parent: () => stackedOn?.(),
    onSnap: (point) => (rest = point),
    onDismiss() {
      popup.requestClose("swipe")
      requestAnimationFrame(() => {
        const point = rest ?? sheet.snapPoints()[0]?.value
        if (layer.active() && point !== undefined) {
          sheet.snapTo(point, "imperative")
        }
      })
    },
  })
  sheetLayers.set(layer, () => sheet)
  config.onSheet?.(sheet)
  sheet.open(popup.opener() !== "initial")
  return {
    close: () => sheet.close(),
    destroy() {
      sheetLayers.delete(layer)
      sheet.destroy()
      config.onSheet?.(undefined)
    },
  }
}

/**
 * Makes the sheet presentation available on the native host, as the sheet
 * entry does once an app imports it: a popup with `presentation="sheet"`
 * presents as a sheet, and one with `"auto"` does while `phone()` says the
 * screen is phone-sized.
 * @experimental
 */
function presentSheets({ phone }: { phone: () => boolean }) {
  sheets.phone = phone
  sheets.present = present
}

export { presentSheets }
