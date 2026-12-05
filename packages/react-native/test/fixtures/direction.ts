import { I18nManager } from "react-native"

let replaced: jest.ReplaceProperty<boolean> | undefined

afterEach(() => replaced?.restore())

function layOutIn(direction: "ltr" | "rtl") {
  replaced = jest.replaceProperty(I18nManager, "isRTL", direction === "rtl")
}

export { layOutIn }
