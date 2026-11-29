import { nativeElement } from "../../foundation/kernel/native-element"
import type { NativeBehavior } from "../../foundation/kernel/native-host"
import type { WaterfallApi } from "./waterfall-api"

/**
 * Waterfall's behavior on the native host. While a row is mounted it joins
 * the waterfall's roving group, as its `bind` does on the DOM host, so the
 * controller can focus a span's row.
 * @experimental
 */
const waterfallNative: NativeBehavior<WaterfallApi> = {
  row: (part) => part.api.internal.bindRow(nativeElement(part), part),
}

export { waterfallNative }
