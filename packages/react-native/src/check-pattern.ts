import {
  type Action,
  actionsOf,
  type CheckOptions,
  describe,
  type HostNode,
  nameOf,
  performWatched,
  watched,
  readTree,
  roleOf,
  shownNodes,
  stateOf,
  textOf,
} from "./host-tree"

/**
 * A pattern the native check knows, by its WAI-ARIA Authoring Practices name,
 * or by its role where the Practices have none, like `"img"`. A meter has
 * the progressbar role on native, and must always have a value. Pass a
 * separator's own view as the root of `"separator"`, since nothing marks one,
 * and a pagination's for `"pagination"`, whose current page is any selected button.
 * A scroll area's content is what its ScrollView holds; beside it, only a
 * named button (scroll-to-end) may reach a screen reader.
 * A calendar's days are its buttons with a selected state; pass one that can
 * change, since read-only isn't in the native tree.
 * A toolbar's buttons and toggles are checked as `"button"` checks them.
 * A file input's remove buttons are the buttons inside its list.
 * A toast's buttons and links each dismiss it, as action and close parts do
 * unless told otherwise; render some toasts before the check.
 * A tooltip's triggers are its buttons, each named or described by its text.
 * A treegrid's rows are the buttons in its grid view, each read as one element.
 * A hover card's triggers are its links, which activating never opens.
 * A menu's button is the first with an expanded state; its items are the
 * menu items, checkboxes and radios it shows once open, and a menu item with
 * an expanded state opens a submenu.
 * A menubar's triggers are the menu items with an expanded state inside its
 * view; the first enabled one's menu is checked as `"menu"` checks it.
 * A tree's items are its buttons, its branches those with an expanded state.
 * A combobox that's a `TextInput` is checked as an editable one: typing
 * opens its list, which it does by typing a letter and taking it back out.
 * A command list is a `TextInput` combobox over an inline list that never
 * closes: it types a letter and takes it back out, and runs a command.
 * A trigger menu's field is its first `TextInput`, and its list opens on
 * the first of `@`, `/`, `#` and `:` typed at the end that opens it.
 * @experimental
 */
type NativePattern =
  | "accordion"
  | "alertdialog"
  | "button"
  | "calendar"
  | "carousel"
  | "checkbox"
  | "combobox"
  | "command"
  | "date-picker"
  | "dialog"
  | "disclosure"
  | "file-input"
  | "hover-card"
  | "img"
  | "listbox"
  | "menu"
  | "menubar"
  | "meter"
  | "pagination"
  | "progressbar"
  | "radio-group"
  | "scroll-area"
  | "separator"
  | "slider"
  | "switch"
  | "tabs"
  | "textbox"
  | "timeline"
  | "toast"
  | "toolbar"
  | "tooltip"
  | "tree"
  | "treegrid"
  | "trigger-menu"
  | "window-splitter"

function createContext(root: HostNode, options: CheckOptions) {
  const problems: string[] = []
  const elements = () => readTree(root, options.os).elements
  return {
    ...options,
    root,
    problems,
    problem: (node: HostNode, problem: string) =>
      problems.push(
        `${node === root ? "The tree" : describe(node)} ${problem}`
      ),
    elements,
    withRole: (role: string) =>
      elements().filter((node) => roleOf(node) === role),
  }
}

type Context = ReturnType<typeof createContext>

const isDisabled = (node: HostNode) =>
  stateOf(node).disabled === true || node.props.disabled === true

function requireName(context: Context, node: HostNode, role: string) {
  if (!nameOf(node)) {
    context.problem(
      node,
      `has no name; ${/^[aeiou]/.test(role) ? "an" : "a"} ${role} needs an accessibilityLabel or text inside it.`
    )
  }
}

// Each control is found again after a press by its place among its role's.
async function checkActivationToggles(
  context: Context,
  role: string,
  index: number,
  read: (node: HostNode) => unknown
) {
  const control = () => context.withRole(role)[index]
  const before = read(control())
  await performWatched(control(), "activate", context.act)
  const after = read(control())
  if (after === before) {
    context.problem(
      control(),
      `stays ${String(before)} after the activate action; activating a ${role} toggles it.`
    )
    return
  }
  await performWatched(control(), "activate", context.act)
}

// A toggle button is a button with a pressed state, which React Native
// exposes as the togglebutton role with a checked state.
async function buttonPattern(context: Context) {
  const buttons = context.withRole("button")
  const toggles = context.withRole("togglebutton")
  if (!buttons.length && !toggles.length) {
    context.problem(
      context.root,
      "has no element with the button role, so it isn't a button (APG button)."
    )
    return
  }
  for (const button of buttons) {
    requireName(context, button, "button")
  }
  for (const index of buttons.keys()) {
    const button = context.withRole("button")[index]
    if (!isDisabled(button)) {
      await performWatched(button, "activate", context.act)
    }
  }
  for (const [index, toggle] of toggles.entries()) {
    requireName(context, toggle, "togglebutton")
    if (typeof stateOf(toggle).checked !== "boolean") {
      context.problem(
        toggle,
        "has no pressed state; a toggle button's checked state is true or false (APG button)."
      )
    } else if (!isDisabled(toggle)) {
      await checkActivationToggles(
        context,
        "togglebutton",
        index,
        (node) => stateOf(node).checked
      )
    }
  }
}

// A tooltip's text names or describes its trigger. A toggleable one shows
// on activate and hides on the next, and never takes focus.
async function tooltipPattern(context: Context) {
  const buttons = () => context.withRole("button")
  if (!buttons().length) {
    context.problem(
      context.root,
      "has no button for a tooltip to name or describe."
    )
    return
  }
  const shown = () => shownNodes(context.root).length
  for (const index of buttons().keys()) {
    const button = () => buttons()[index]!
    requireName(context, button(), "button")
    const { accessibilityLabel, accessibilityHint } = button().props
    if (!accessibilityLabel && !accessibilityHint) {
      context.problem(
        button(),
        "is neither named nor described by its tooltip; the tooltip's text becomes its accessibilityLabel or accessibilityHint."
      )
    }
    if (isDisabled(button())) {
      continue
    }
    const before = shown()
    const requests = await performWatched(button(), "activate", context.act)
    if (requests.length) {
      context.problem(
        button(),
        "requests accessibility focus when it's activated; a tooltip never takes focus."
      )
    }
    // A press closes any tooltip; only a toggleable one opens.
    if (shown() <= before) {
      continue
    }
    await performWatched(button(), "activate", context.act)
    if (shown() !== before) {
      context.problem(
        button(),
        "leaves its tooltip open when activated again; a toggleable tooltip's trigger closes it."
      )
    }
  }
}

// A hover card's trigger stays a plain link: activating it follows the link,
// and only a pointer resting on it opens the card.
async function hoverCardPattern(context: Context) {
  const links = () => context.withRole("link")
  if (!links().length) {
    context.problem(context.root, "has no link for a hover card to preview.")
    return
  }
  const shown = () => shownNodes(context.root).length
  for (const index of links().keys()) {
    requireName(context, links()[index]!, "link")
    if (isDisabled(links()[index]!)) {
      continue
    }
    const before = shown()
    const requests = await performWatched(
      links()[index]!,
      "activate",
      context.act
    )
    if (shown() > before) {
      context.problem(
        links()[index]!,
        "opens its card when activated; a hover card's link only follows the link."
      )
    }
    if (requests.length) {
      context.problem(
        links()[index]!,
        "requests accessibility focus when it's activated; a hover card's link only follows the link."
      )
    }
  }
}

// There's no WAI-ARIA pattern for a file input; its buttons are found again
// by name, since each removal takes one away.
async function fileInputPattern(context: Context) {
  const buttons = context.withRole("button")
  if (!buttons.length) {
    context.problem(
      context.root,
      "has no element with the button role, so nothing opens the picker."
    )
    return
  }
  for (const button of buttons) {
    requireName(context, button, "button")
  }
  const removers = () => {
    const list = shownNodes(context.root).find(
      (node) => node.props.accessibilityRole === "list"
    )
    return list
      ? readTree(list, context.os).elements.filter(
          (node) => roleOf(node) === "button"
        )
      : []
  }
  const count = (name: string) =>
    removers().filter((node) => nameOf(node) === name).length
  const names = () => [...new Set(removers().map(nameOf))]
  for (const name of names()) {
    const button = removers().find(
      (node) => nameOf(node) === name && !isDisabled(node)
    )
    if (!button) {
      continue
    }
    const before = new Map(names().map((other) => [other, count(other)]))
    await performWatched(button, "activate", context.act)
    const changed = [...before].filter(
      ([other, was]) => count(other) !== (other === name ? was - 1 : was)
    )
    if (changed.length) {
      context.problem(
        button,
        "doesn't remove only its own file after the activate action; a remove button in the list takes its item away."
      )
    }
  }
}

async function toastPattern(context: Context) {
  if (!readTree(context.root, context.os).shown.some((node) => textOf(node))) {
    context.problem(
      context.root,
      "shows no toast with text, so a screen reader has nothing to hear."
    )
    return
  }
  const controls = () => [
    ...context.withRole("button"),
    ...context.withRole("link"),
  ]
  for (const control of controls()) {
    requireName(context, control, roleOf(control) ?? "button")
  }
  const count = (name: string) =>
    controls().filter((node) => nameOf(node) === name).length
  for (const name of new Set(controls().map(nameOf))) {
    const control = controls().find(
      (node) => nameOf(node) === name && !isDisabled(node)
    )
    if (!name || !control) {
      continue
    }
    const before = count(name)
    await performWatched(control, "activate", context.act)
    if (count(name) >= before) {
      context.problem(
        control,
        "leaves its toast showing after the activate action; a toast's action and close buttons dismiss it."
      )
    }
  }
}

async function checkboxPattern(context: Context) {
  const checkboxes = context.withRole("checkbox")
  if (!checkboxes.length) {
    context.problem(
      context.root,
      "has no element with the checkbox role, so it isn't a checkbox (APG checkbox)."
    )
    return
  }
  for (const control of checkboxes) {
    requireName(context, control, "checkbox")
    const { checked } = stateOf(control)
    if (typeof checked !== "boolean" && checked !== "mixed") {
      context.problem(
        control,
        'has no checked state; a checkbox is checked, true, unchecked, false, or partly checked, "mixed" (APG checkbox).'
      )
    }
  }
  for (const [index, control] of checkboxes.entries()) {
    if (!isDisabled(control)) {
      await checkActivationToggles(
        context,
        "checkbox",
        index,
        (node) => stateOf(node).checked
      )
    }
  }
}

// Content inside the button is part of its name, not what it discloses.
function content(context: Context, button: HostNode) {
  const own = new Set(shownNodes(button))
  return readTree(context.root, context.os).shown.filter(
    (node) => !own.has(node)
  )
}

// Compares what's shown, not how much: an accordion that opens one item
// closes another.
async function checkContentFollows(
  context: Context,
  button: () => HostNode,
  action: Action,
  apg: string
) {
  const expanded = stateOf(button()).expanded
  const before = content(context, button())
  await performWatched(button(), action, context.act)
  if (stateOf(button()).expanded === expanded) {
    context.problem(
      button(),
      `stays ${expanded ? "expanded" : "collapsed"} after the ${action} action; it shows or hides its content (${apg}).`
    )
    return false
  }
  const after = content(context, button())
  const [from, to] = expanded ? [after, before] : [before, after]
  if (!to.some((node) => !from.includes(node))) {
    context.problem(
      button(),
      `${expanded ? "hides" : "shows"} no content after the ${action} action; its content follows its expanded state (${apg}).`
    )
    return false
  }
  return true
}

const articles = { disclosure: "a", accordion: "an", treeview: "a" }

// An accordion's open item that can't close turns disabled (APG accordion).
// TalkBack offers expand or collapse from the expanded state alone, so on
// Android the button handles them too.
async function checkExpandable(
  context: Context,
  pattern: keyof typeof articles
) {
  const apg = `APG ${pattern}`
  const buttons = () =>
    context
      .withRole("button")
      .filter((node) => typeof stateOf(node).expanded === "boolean")
  if (!buttons().length) {
    context.problem(
      context.root,
      `has no button with an expanded state, so it isn't ${articles[pattern]} ${pattern} (${apg}).`
    )
    return
  }
  for (const button of buttons()) {
    requireName(context, button, "button")
  }
  for (const index of buttons().keys()) {
    const button = () => buttons()[index]
    const follows = async (action: Action) =>
      isDisabled(button()) ||
      (await checkContentFollows(context, button, action, apg))
    if (
      isDisabled(button()) ||
      !(await follows("activate")) ||
      !(await follows("activate")) ||
      context.os !== "android"
    ) {
      continue
    }
    const actions: Action[] = stateOf(button()).expanded
      ? ["collapse", "expand"]
      : ["expand", "collapse"]
    for (const action of actions) {
      if (isDisabled(button())) {
        break
      }
      if (!actionsOf(button()).includes(action)) {
        context.problem(
          button(),
          `has no ${action} action; TalkBack offers it from the expanded state, and changes that state without the content following.`
        )
        break
      }
      if (!(await follows(action))) {
        break
      }
    }
  }
}

// A modal dialog renders in a `Modal`, which isolates it for screen readers,
// and a non-modal one, like a popover, in a view that takes the escape
// gesture. It is named by its title, a header. Native has no dialog role.
function openDialog(context: Context) {
  const shown = shownNodes(context.root)
  const modal =
    shown.find(
      (node) => node.type === "Modal" && node.props.visible !== false
    ) ??
    shown.find((node) => typeof node.props.onAccessibilityEscape === "function")
  const title =
    modal && shownNodes(modal).find((node) => roleOf(node) === "header")
  return modal && title ? { modal, title } : undefined
}

// Opening and closing move the screen reader's focus, and the dialog closes
// from a Close part and from back on Android, the escape gesture on iOS.
async function dialogPattern(context: Context, kind: string) {
  const buttons = context.withRole("button")
  for (const button of buttons) {
    requireName(context, button, "button")
  }
  let trigger: number | undefined
  for (const [index, button] of buttons.entries()) {
    if (isDisabled(button)) {
      continue
    }
    const requests = await performWatched(button, "activate", context.act)
    if (openDialog(context)) {
      trigger = index
      if (!requests.length) {
        context.problem(
          button,
          `requests no accessibility focus when it opens the ${kind}; the screen reader moves into it.`
        )
      }
      break
    }
  }
  const open = () => openDialog(context)
  const reopen = () =>
    performWatched(
      context.withRole("button")[trigger!],
      "activate",
      context.act
    )
  if (trigger === undefined) {
    context.problem(
      context.root,
      `has no button that opens a ${kind} in a Modal, named by its title with the header role.`
    )
    return
  }
  requireName(context, open()!.title, "title")
  const closes = async (label: string, run: () => Promise<unknown[]>) => {
    const requests = await run()
    if (open()) {
      context.problem(context.root, `stays open after ${label}.`)
      return
    }
    if (!requests.length) {
      context.problem(
        context.root,
        `requests no accessibility focus after ${label}; focus returns to the trigger.`
      )
    }
    await reopen()
  }
  const close = context
    .elements()
    .find(
      (node) =>
        roleOf(node) === "button" &&
        shownNodes(open()!.modal).includes(node) &&
        !isDisabled(node)
    )
  if (close) {
    await closes(`${describe(close)}'s activate action`, () =>
      performWatched(close, "activate", context.act)
    )
  }
  if (context.os === "android") {
    if (open()!.modal.type === "Modal") {
      await closes("Android's back", () =>
        performWatched(open()!.modal, "back", context.act)
      )
    }
    await checkExpandFocus(context, trigger)
    return
  }
  const escapable = shownNodes(open()!.modal).find(
    (node) => typeof node.props.onAccessibilityEscape === "function"
  )
  if (!escapable) {
    context.problem(
      open()!.modal,
      `has no view that takes VoiceOver's escape gesture, which closes the ${kind}.`
    )
    return
  }
  await closes("the escape action", () =>
    performWatched(escapable, "escape", context.act)
  )
}

// TalkBack's collapse and expand on a popup's trigger close and open it as a
// press does, moving the screen reader's focus each time.
async function checkExpandFocus(context: Context, index: number) {
  const trigger = () => context.withRole("button")[index]
  for (const action of ["collapse", "expand"] as const) {
    if (!actionsOf(trigger()).includes(action)) {
      return
    }
    const requests = await performWatched(trigger(), action, context.act)
    if (!!openDialog(context) !== (action === "expand")) {
      return
    }
    if (!requests.length) {
      context.problem(
        trigger(),
        `requests no accessibility focus after the ${action} action; the screen reader moves ${action === "expand" ? "into the popup" : "back to the trigger"}.`
      )
    }
  }
}

// An image still loading or that failed is hidden, and its fallback is read.
async function imgPattern(context: Context) {
  const images = context.withRole("image")
  for (const image of images) {
    requireName(context, image, "image")
  }
  if (!images.length && !context.elements().some((node) => nameOf(node))) {
    context.problem(
      context.root,
      "has no image and no text, so a screen reader reads nothing."
    )
  }
}

// Pages and steps are buttons, and the current page is the one selected
// button, since neither OS has a current state.
async function paginationPattern(context: Context) {
  const buttons = () => context.withRole("button")
  const current = () =>
    buttons().filter((button) => stateOf(button).selected === true)
  if (!buttons().length) {
    context.problem(
      context.root,
      "has no element with the button role, so it has no pages."
    )
    return
  }
  for (const button of buttons()) {
    requireName(context, button, "button")
  }
  if (current().length !== 1) {
    context.problem(
      context.root,
      current().length
        ? `has ${current().length} selected pages; one page is current.`
        : "has no selected page; the current page is selected."
    )
    return
  }
  for (const index of buttons().keys()) {
    const button = buttons()[index]
    if (!button || isDisabled(button) || stateOf(button).selected === true) {
      continue
    }
    const [before] = current()
    await performWatched(button, "activate", context.act)
    const after = current()
    if (after.length !== 1 || after[0] === before) {
      context.problem(
        button,
        `leaves the current page "${nameOf(before)}" after the activate action; a page or a step that isn't disabled goes to another page.`
      )
    }
  }
}

// Days are buttons with a selected state, since neither OS has a grid cell.
// Each is found again by name, since a day of another month turns the months.
async function calendarPattern(context: Context) {
  const days = () =>
    context
      .withRole("button")
      .filter((button) => typeof stateOf(button).selected === "boolean")
  if (!days().length) {
    context.problem(
      context.root,
      "has no button with a selected state, so it has no days."
    )
    return
  }
  for (const day of days()) {
    requireName(context, day, "day")
  }
  for (const name of days().map(nameOf)) {
    const day = () => days().find((node) => nameOf(node) === name)
    const before = day()
    if (!name || !before || isDisabled(before) || stateOf(before).selected) {
      continue
    }
    await performWatched(before, "activate", context.act)
    const after = day()
    if (after && stateOf(after).selected !== true) {
      context.problem(
        after,
        "isn't selected after the activate action; activating a day that isn't disabled selects it."
      )
    }
  }
}

// A date picker's trigger opens its calendar in a popup that takes the escape
// gesture and moves the screen reader in. Activating a day picks it: once the
// popup closes, focus goes back to the trigger, and the day reads selected.
async function datePickerPattern(context: Context) {
  const buttons = () => context.withRole("button")
  for (const button of buttons()) {
    requireName(context, button, "button")
  }
  const popup = () =>
    shownNodes(context.root).find(
      (node) => typeof node.props.onAccessibilityEscape === "function"
    )
  const days = () => {
    const shown = popup()
    return shown
      ? shownNodes(shown).filter(
          (node) =>
            roleOf(node) === "button" &&
            typeof stateOf(node).selected === "boolean"
        )
      : []
  }
  const trigger = buttons().findIndex(
    (button) =>
      !isDisabled(button) && typeof stateOf(button).expanded === "boolean"
  )
  const open = async () => {
    const requests = await performWatched(
      buttons()[trigger]!,
      "activate",
      context.act
    )
    return popup() ? requests : undefined
  }
  const requests = trigger < 0 ? undefined : await open()
  if (!requests) {
    context.problem(
      context.root,
      "has no button that opens its calendar in a view that takes the escape gesture."
    )
    return
  }
  if (!requests.length) {
    context.problem(
      buttons()[trigger]!,
      "requests no accessibility focus when it opens the calendar; the screen reader moves into it."
    )
  }
  requireName(context, popup()!, "popup")
  for (const day of days()) {
    requireName(context, day, "day")
  }
  const name = days()
    .filter((day) => !isDisabled(day) && !stateOf(day).selected)
    .map(nameOf)
    .find(Boolean)
  if (!name) {
    context.problem(
      popup()!,
      "shows no day that can be picked, so picking one can't be checked."
    )
    return
  }
  const picked = () => days().find((day) => nameOf(day) === name)
  const closing = await performWatched(picked()!, "activate", context.act)
  if (!popup()) {
    if (!closing.length) {
      context.problem(
        context.root,
        "requests no accessibility focus after a day closes the calendar; focus returns to the trigger."
      )
    }
    await open()
  }
  const after = picked()
  if (!after || stateOf(after).selected !== true) {
    context.problem(
      after ?? context.root,
      "isn't selected after the activate action; activating a day that isn't disabled picks it."
    )
  }
  if (context.os === "android") {
    await checkExpandFocus(context, trigger)
  }
}

// Activating a radio checks it and unchecks the one checked before.
async function radioGroupPattern(context: Context) {
  const radios = context.withRole("radio")
  if (!radios.length) {
    context.problem(
      context.root,
      "has no element with the radio role, so it isn't a radio group (APG radio group)."
    )
    return
  }
  for (const radio of radios) {
    requireName(context, radio, "radio")
    if (typeof stateOf(radio).checked !== "boolean") {
      context.problem(
        radio,
        "has no checked state; a radio is checked, true, or unchecked, false (APG radio group)."
      )
    }
  }
  const checked = radios.filter((radio) => stateOf(radio).checked === true)
  if (checked.length > 1) {
    context.problem(
      context.root,
      `has ${checked.length} checked radios; one is checked at most (APG radio group).`
    )
    return
  }
  const index = radios.findIndex(
    (radio) => stateOf(radio).checked === false && !isDisabled(radio)
  )
  if (index === -1) {
    return
  }
  await performWatched(radios[index], "activate", context.act)
  const after = context.withRole("radio")
  if (
    after[index] &&
    after.some(
      (radio, at) => (stateOf(radio).checked === true) !== (at === index)
    )
  ) {
    context.problem(
      after[index],
      "isn't the only checked radio after the activate action; activating a radio checks it and unchecks the others (APG radio group)."
    )
  }
}

async function switchPattern(context: Context) {
  const switches = context.withRole("switch")
  if (!switches.length) {
    context.problem(
      context.root,
      "has no element with the switch role, so it isn't a switch (APG switch)."
    )
    return
  }
  for (const control of switches) {
    requireName(context, control, "switch")
    if (typeof stateOf(control).checked !== "boolean") {
      context.problem(
        control,
        "has no checked state; a switch is on, true, or off, false (APG switch)."
      )
    }
  }
  for (const [index, control] of switches.entries()) {
    if (!isDisabled(control)) {
      await checkActivationToggles(
        context,
        "switch",
        index,
        (node) => stateOf(node).checked
      )
    }
  }
}

// Each tab is its own accessible element, reached by swiping, with no roving
// tab stop, so every tab on screen must be one.
async function tabsPattern(context: Context) {
  const shown = shownNodes(context.root)
  // VoiceOver hears a tab list only from `tabbar`, TalkBack only from `tablist`.
  const listRole = context.os === "ios" ? "tabbar" : "tablist"
  if (!shown.some((node) => roleOf(node) === listRole)) {
    context.problem(
      context.root,
      `has no element with the ${listRole} role, so it isn't tabs (APG tabs).`
    )
    return
  }
  const elements = context.elements()
  for (const tab of shown.filter((node) => roleOf(node) === "tab")) {
    if (!elements.includes(tab)) {
      context.problem(
        tab,
        "can't be reached; each tab is its own accessible element (APG tabs)."
      )
    }
  }
  const tabs = context.withRole("tab")
  for (const tab of tabs) {
    requireName(context, tab, "tab")
    if (typeof stateOf(tab).selected !== "boolean") {
      context.problem(
        tab,
        "has no selected state; the active tab is selected, true, and the others false (APG tabs)."
      )
    }
  }
  const selected = tabs.filter((tab) => stateOf(tab).selected === true)
  if (tabs.length && selected.length !== 1) {
    context.problem(
      context.root,
      selected.length
        ? `has ${selected.length} selected tabs; one tab is active (APG tabs).`
        : "has no selected tab; one tab is active (APG tabs)."
    )
  }
  for (const index of tabs.keys()) {
    const tab = context.withRole("tab")[index]
    if (isDisabled(tab) || stateOf(tab).selected === true) {
      continue
    }
    await performWatched(tab, "activate", context.act)
    const after = context.withRole("tab")
    if (stateOf(after[index]).selected !== true) {
      context.problem(
        after[index],
        "isn't selected after the activate action; activating a tab selects it (APG tabs)."
      )
    } else if (
      after.some(
        (other, at) => at !== index && stateOf(other).selected === true
      )
    ) {
      context.problem(
        after[index],
        "leaves another tab selected after the activate action; one tab is active (APG tabs)."
      )
    }
  }
}

// The slides read are what's in view; an indicator's activate shows its
// page, so what's read beside the controls changes.
async function carouselPattern(context: Context) {
  const controls = new Set(["button", "tab", "tabbar", "tablist"])
  const slides = () =>
    context
      .elements()
      .filter((node) => !controls.has(roleOf(node) ?? ""))
      .map((node) => nameOf(node))
      .join("|")
  for (const button of context.withRole("button")) {
    requireName(context, button, "button")
  }
  if (!slides()) {
    context.problem(
      context.root,
      "reads nothing beside its controls; the slides in view are read (APG carousel)."
    )
  }
  if (!context.withRole("tab").length) {
    return
  }
  await tabsPattern(context)
  const tabs = context.withRole("tab")
  const index = tabs.findIndex(
    (tab) => !isDisabled(tab) && stateOf(tab).selected !== true
  )
  if (index < 0) {
    return
  }
  const before = slides()
  await performWatched(tabs[index], "activate", context.act)
  if (slides() === before) {
    context.problem(
      context.withRole("tab")[index],
      "shows the same slides after the activate action; an indicator shows its page (APG carousel)."
    )
  }
}

// check-code: allow return-type recursive, so TypeScript cannot infer it.
function textFieldsIn(node: HostNode): HostNode[] {
  const inside = (node.children ?? []).flatMap((child) =>
    typeof child === "string" ? [] : textFieldsIn(child)
  )
  return node.type === "TextInput" ? [node, ...inside] : inside
}

async function textboxPattern(context: Context) {
  const fields = textFieldsIn(context.root)
  if (!fields.length) {
    context.problem(context.root, "has no text field, so it isn't a textbox.")
    return
  }
  const elements = context.elements()
  for (const field of fields) {
    if (!elements.includes(field)) {
      context.problem(
        field,
        "isn't an accessible element of its own, so a screen reader can't reach it to edit it."
      )
      continue
    }
    requireName(context, field, "text field")
    if (stateOf(field).disabled === true && field.props.editable !== false) {
      context.problem(
        field,
        "is disabled for the screen reader but can still be edited."
      )
    }
  }
}

// Neither platform has a separator role, so a separator is checked for what
// it must not be: an element read on its own, or a keyboard stop.
async function separatorPattern(context: Context) {
  for (const node of context.elements()) {
    context.problem(
      node,
      "is an element a screen reader stops on; a separator is structure, never read on its own."
    )
  }
  for (const node of shownNodes(context.root)) {
    const role = roleOf(node)
    if (role !== undefined && role !== "none") {
      context.problem(
        node,
        `has the ${role} role; a separator has no role on native, or "none".`
      )
    }
    if (node.props.focusable === true) {
      context.problem(
        node,
        "is a keyboard stop; a separator is never focusable."
      )
    }
  }
}

// Screen readers scroll a ScrollView themselves, item by item, so drawn
// scrollbars stay hidden and the content must not be one element.
async function scrollAreaPattern(context: Context) {
  const scrollViews = shownNodes(context.root).filter((node) =>
    /ScrollView$/.test(node.type)
  )
  if (!scrollViews.length) {
    context.problem(
      context.root,
      "has no ScrollView, so a screen reader can't scroll it."
    )
  }
  const elements = context.elements()
  const inside = new Set(
    scrollViews.flatMap((node) => readTree(node, context.os).elements)
  )
  for (const node of scrollViews) {
    if (elements.includes(node)) {
      context.problem(
        node,
        "is one accessible element, so a screen reader can't read its content item by item."
      )
    }
  }
  for (const node of elements) {
    if (inside.has(node) || scrollViews.includes(node)) {
      continue
    }
    if (roleOf(node) === "button") {
      requireName(context, node, "button")
    } else {
      context.problem(
        node,
        "is read beside the ScrollView; a scroll area's scrollbars, thumbs and corner are hidden from screen readers."
      )
    }
  }
}

async function toolbarPattern(context: Context) {
  const bars = shownNodes(context.root).filter(
    (node) => roleOf(node) === "toolbar"
  )
  if (!bars.length) {
    context.problem(
      context.root,
      "has no view with the toolbar role, so it isn't a toolbar (APG toolbar)."
    )
    return
  }
  const elements = context.elements()
  const controls = new Set<HostNode>()
  for (const bar of bars) {
    if (elements.includes(bar)) {
      context.problem(
        bar,
        "is one accessible element; each control in a toolbar is its own, reached by swiping."
      )
      continue
    }
    if (bars.length > 1 && !nameOf(bar)) {
      context.problem(
        bar,
        "has no name; a screen has more than one toolbar, so each needs an accessibilityLabel (APG toolbar)."
      )
    }
    const inside = shownNodes(bar).filter((node) => elements.includes(node))
    if (!inside.length) {
      context.problem(
        bar,
        "holds no control; a toolbar groups buttons, toggles, links and fields."
      )
    }
    inside.forEach((node) => controls.add(node))
  }
  const isButton = (node: HostNode) =>
    roleOf(node) === "button" || roleOf(node) === "togglebutton"
  for (const control of controls) {
    if (!isButton(control)) {
      requireName(context, control, roleOf(control) ?? "control")
    }
  }
  if ([...controls].some(isButton)) {
    await buttonPattern(context)
  }
}

// Native has no row role: each row is a button read as one element, which
// activating selects, so a span with children opens and closes from the
// expand and collapse actions instead.
async function treegridPattern(context: Context) {
  const grids = shownNodes(context.root).filter(
    (node) => roleOf(node) === "grid"
  )
  if (!grids.length) {
    context.problem(
      context.root,
      "has no view with the grid role, so it isn't a treegrid (APG treegrid)."
    )
    return
  }
  for (const grid of grids) {
    if (context.elements().includes(grid)) {
      context.problem(
        grid,
        "is one accessible element; each row of a treegrid is read on its own."
      )
      continue
    }
    const rows = () =>
      shownNodes(grid).filter(
        (node) => roleOf(node) === "button" && context.elements().includes(node)
      )
    if (!rows().length) {
      context.problem(grid, "holds no row a screen reader can read.")
      continue
    }
    for (const row of rows()) {
      requireName(context, row, "row")
    }
    for (const name of rows().map(nameOf)) {
      const row = () => rows().find((node) => nameOf(node) === name)
      if (!name || !row() || isDisabled(row()!)) {
        continue
      }
      if (!stateOf(row()!).selected) {
        await performWatched(row()!, "activate", context.act)
        if (row() && stateOf(row()!).selected !== true) {
          context.problem(
            row()!,
            "isn't selected after the activate action; activating a row selects its span."
          )
        }
      }
      const expanded = row() && stateOf(row()!).expanded
      if (typeof expanded !== "boolean") {
        continue
      }
      const actions: Action[] = expanded
        ? ["collapse", "expand"]
        : ["expand", "collapse"]
      for (const action of actions) {
        if (!actionsOf(row()!).includes(action)) {
          context.problem(
            row()!,
            `has no ${action} action; activating a row selects it, so a screen reader opens and closes a span with its actions.`
          )
          break
        }
        await performWatched(row()!, action, context.act)
        if (stateOf(row()!).expanded !== (action === "expand")) {
          context.problem(
            row()!,
            `stays ${action === "expand" ? "collapsed" : "expanded"} after the ${action} action.`
          )
          break
        }
      }
    }
  }
}

// Native has no list item or feed article roles, so only the list is found.
async function timelinePattern(context: Context) {
  const lists = shownNodes(context.root).filter(
    (node) => roleOf(node) === "list"
  )
  if (!lists.length) {
    context.problem(
      context.root,
      "has no view with the list role, so it isn't a timeline."
    )
    return
  }
  const elements = context.elements()
  for (const list of lists) {
    if (elements.includes(list)) {
      context.problem(
        list,
        "is one accessible element; each event in a timeline is read on its own."
      )
      continue
    }
    if (lists.length > 1 && !list.props.accessibilityLabel) {
      context.problem(
        list,
        "has no name; a screen has more than one timeline, so each needs an accessibilityLabel."
      )
    }
    const inside = shownNodes(list).filter((node) => elements.includes(node))
    if (!inside.length) {
      context.problem(list, "holds no event a screen reader can read.")
    }
    for (const node of inside) {
      requireName(context, node, roleOf(node) ?? "element")
    }
  }
  if (context.withRole("button").length) {
    await buttonPattern(context)
  }
}

// Without value text, VoiceOver reads the value as a share of max minus min.
async function barPattern(context: Context, pattern: "progressbar" | "meter") {
  const bars = shownNodes(context.root).filter(
    (node) => roleOf(node) === "progressbar"
  )
  if (!bars.length) {
    context.problem(
      context.root,
      `has no element with the progressbar role, so it isn't a ${pattern}.`
    )
    return
  }
  const elements = context.elements()
  for (const bar of bars) {
    if (!elements.includes(bar)) {
      context.problem(
        bar,
        `isn't an accessible element; a screen reader reads a ${pattern} as one element with its value.`
      )
      continue
    }
    // Android's description is the value text alone, unless a label leads it.
    if (
      context.os === "android" &&
      bar.props.accessibilityValue?.text &&
      !bar.props.accessibilityLabel
    ) {
      context.problem(
        bar,
        `has no name on Android, where its description is its value alone; name a ${pattern} with a label part or aria-label.`
      )
    } else {
      requireName(context, bar, pattern)
    }
    if (
      bar.props.focusable === true ||
      (context.os === "android" && bar.props.accessible === true)
    ) {
      context.problem(
        bar,
        `is a keyboard stop; a ${pattern} is read, never focused.`
      )
    }
    const { min, max, now, text } = (bar.props.accessibilityValue ?? {}) as {
      min?: number
      max?: number
      now?: number
      text?: string
    }
    if (now === undefined) {
      if (pattern === "meter" && !(context.os === "android" && text)) {
        context.problem(bar, "has no current value; a meter always has one.")
      }
      continue
    }
    if (min !== undefined && max !== undefined && (now < min || now > max)) {
      context.problem(bar, `is ${now}, outside its range of ${min} to ${max}.`)
    }
    if (!text) {
      context.problem(
        bar,
        "has no value text, so VoiceOver reads its value as a fraction of its range."
      )
    }
  }
}

const valueOf = (node: HostNode) =>
  (node.props.accessibilityValue ?? {}) as {
    min?: number
    max?: number
    now?: number
    text?: string
  }

// A thumb is found again after each action by its place among the thumbs.
async function checkAdjusts(
  context: Context,
  index: number,
  action: "increment" | "decrement",
  widget: string
) {
  const thumb = () => context.withRole("adjustable")[index]
  const { min, max, now } = valueOf(thumb())
  if (now === undefined || now === (action === "increment" ? max : min)) {
    return
  }
  await performWatched(thumb(), action, context.act)
  const after = valueOf(thumb()).now
  const moved =
    after !== undefined && (after - now) * (action === "increment" ? 1 : -1) > 0
  if (!moved) {
    context.problem(
      thumb(),
      `stays at ${now} after the ${action} action; a screen reader's ${action} moves a ${widget} a step.`
    )
    return
  }
  await performWatched(
    thumb(),
    action === "increment" ? "decrement" : "increment",
    context.act
  )
}

// With a value text, Android sends no number: a step shows only in the text,
// and a thumb at either end moves only the other way.
async function checkTextAdjusts(
  context: Context,
  index: number,
  widget: string
) {
  const thumb = () => context.withRole("adjustable")[index]
  const { text } = valueOf(thumb())
  for (const [action, back] of [
    ["increment", "decrement"],
    ["decrement", "increment"],
  ] as const) {
    await performWatched(thumb(), action, context.act)
    if (valueOf(thumb()).text !== text) {
      await performWatched(thumb(), back, context.act)
      if (valueOf(thumb()).text !== text) {
        context.problem(
          thumb(),
          `doesn't return to "${text}" after the ${action} and ${back} actions; a screen reader's ${back} moves a ${widget} back a step.`
        )
      }
      return
    }
  }
  context.problem(
    thumb(),
    `reads "${text}" after both the increment and decrement actions; a screen reader's adjustment moves a ${widget} a step.`
  )
}

// Each thumb, or a window splitter's handle, is one adjustable element:
// VoiceOver's swipes and TalkBack's adjustments arrive as the increment and
// decrement actions.
const adjustablePattern = (widget: string) => async (context: Context) => {
  const thumbs = context.withRole("adjustable")
  if (!thumbs.length) {
    context.problem(
      context.root,
      `has no accessible element with the adjustable role, so it isn't a ${widget}.`
    )
    return
  }
  for (const [index, thumb] of thumbs.entries()) {
    requireName(context, thumb, widget)
    const { min, max, now, text } = valueOf(thumb)
    const textOnly =
      context.os === "android" && Boolean(text) && now === undefined
    if (!textOnly) {
      if (now === undefined || min === undefined || max === undefined) {
        context.problem(
          thumb,
          `has no current value and range; a ${widget} always has them.`
        )
        continue
      }
      if (now < min || now > max) {
        context.problem(
          thumb,
          `is ${now}, outside its range of ${min} to ${max}.`
        )
      }
      if (text === undefined) {
        context.problem(
          thumb,
          "has no value text, so VoiceOver reads its value as a fraction of its range."
        )
      }
    }
    const actions = actionsOf(thumb)
    for (const action of ["increment", "decrement"] as const) {
      if (!actions.includes(action)) {
        context.problem(
          thumb,
          `doesn't declare the ${action} action, which a screen reader adjusts a ${widget} with.`
        )
      } else if (!textOnly && !isDisabled(thumb)) {
        await checkAdjusts(context, index, action, widget)
      }
    }
    if (
      textOnly &&
      actions.includes("increment") &&
      actions.includes("decrement") &&
      !isDisabled(thumb)
    ) {
      await checkTextAdjusts(context, index, widget)
    }
  }
}

// Native has no option role: an option is a button with a selected state,
// which means the committed value.
const optionsOf = (context: Context) =>
  context
    .withRole("button")
    .filter((node) => typeof stateOf(node).selected === "boolean")

// Each option is its own element, named, and activating one that isn't
// disabled selects it while a disabled one stays unselected (APG listbox).
async function listboxPattern(context: Context) {
  if (!optionsOf(context).length) {
    context.problem(
      context.root,
      "has no button with a selected state, so it has no options (APG listbox)."
    )
    return
  }
  for (const option of optionsOf(context)) {
    requireName(context, option, "option")
  }
  await checkActivationSelects(context, "APG listbox")
}

// Each item is its own element, named. A branch shows its items while it's
// expanded, and with a selection, activating an item selects it (APG treeview).
async function treePattern(context: Context) {
  const items = context.withRole("button")
  if (!items.length) {
    context.problem(
      context.root,
      "has no button, so it has no items (APG treeview)."
    )
    return
  }
  for (const item of items) {
    requireName(context, item, "tree item")
  }
  const branched = items.some(
    (item) => typeof stateOf(item).expanded === "boolean"
  )
  if (branched && context.os === "ios") {
    await checkExpandable(context, "treeview")
  } else if (branched) {
    await checkBranchActions(context)
  }
  await checkActivationSelects(context, "APG treeview")
}

// TalkBack opens a branch with its expand action, so on Android a branch
// that only selects on activation, like with `expandOnPress={false}`, passes.
async function checkBranchActions(context: Context) {
  const branches = () =>
    context
      .withRole("button")
      .filter((node) => typeof stateOf(node).expanded === "boolean")
  for (const index of branches().keys()) {
    const branch = () => branches()[index]
    const actions: Action[] = stateOf(branch()).expanded
      ? ["collapse", "expand"]
      : ["expand", "collapse"]
    for (const action of actions) {
      if (!branch() || isDisabled(branch())) {
        break
      }
      if (!actionsOf(branch()).includes(action)) {
        context.problem(
          branch(),
          `has no ${action} action; TalkBack opens and closes a branch with it.`
        )
        break
      }
      if (
        !(await checkContentFollows(context, branch, action, "APG treeview"))
      ) {
        break
      }
    }
  }
}

async function checkActivationSelects(context: Context, apg: string) {
  for (const name of optionsOf(context).map(nameOf)) {
    const option = () =>
      optionsOf(context).find((node) => nameOf(node) === name)
    const before = option()
    if (!name || !before || stateOf(before).selected) {
      continue
    }
    await performWatched(before, "activate", context.act)
    const after = option()
    if (!after) {
      continue
    }
    if (isDisabled(before) && stateOf(after).selected) {
      context.problem(
        after,
        "is selected after the activate action, though it's disabled."
      )
    } else if (!isDisabled(before) && stateOf(after).selected !== true) {
      context.problem(
        after,
        `isn't selected after the activate action; activating an option selects it (${apg}).`
      )
    }
  }
}

const openModal = (context: Context) =>
  shownNodes(context.root).find(
    (node) => node.type === "Modal" && node.props.visible !== false
  )

// APG select-only combobox: opening moves the screen reader into the options,
// and choosing one, back on Android or iOS's escape gesture closes the list
// with focus back on the combobox.
async function comboboxPattern(context: Context) {
  const box = () => context.withRole("combobox")[0]
  if (!box()) {
    context.problem(
      context.root,
      "has no element with the combobox role, so it isn't a combobox (APG combobox)."
    )
    return
  }
  requireName(context, box(), "combobox")
  if (typeof stateOf(box()).expanded !== "boolean") {
    context.problem(
      box(),
      "has no expanded state; a combobox says whether its list is open (APG combobox)."
    )
    return
  }
  if (isDisabled(box())) {
    return
  }
  if (box().type === "TextInput") {
    return editableComboboxPattern(context, box)
  }
  const open = () => stateOf(box()).expanded === true
  const activate = (node: HostNode) =>
    performWatched(node, "activate", context.act)
  if (open()) {
    await activate(box())
  }
  const opening = await activate(box())
  if (!open()) {
    context.problem(
      box(),
      "stays collapsed after the activate action; activating a combobox opens its list (APG combobox)."
    )
    return
  }
  if (!opening.length) {
    context.problem(
      box(),
      "requests no accessibility focus when it opens its list; the screen reader moves into it."
    )
  }
  if (!optionsOf(context).length) {
    context.problem(
      context.root,
      "shows no option once open; an option is a button with a selected state."
    )
    return
  }
  for (const option of optionsOf(context)) {
    requireName(context, option, "option")
  }
  const target = optionsOf(context).find(
    (node) => !isDisabled(node) && !stateOf(node).selected
  )
  if (target) {
    const name = nameOf(target)
    const chosen = () =>
      optionsOf(context).find((node) => nameOf(node) === name)
    const requests = await activate(target)
    if (!open()) {
      if (!requests.length) {
        context.problem(
          box(),
          "requests no accessibility focus after an option closes the list; focus returns to the combobox."
        )
      }
      await activate(box())
    }
    const after = chosen()
    if (after && stateOf(after).selected !== true) {
      context.problem(
        after,
        "isn't selected once chosen; an option's selected state is the committed value."
      )
    }
  }
  if (!open()) {
    await activate(box())
  }
  const closes = async (label: string, run: () => Promise<unknown[]>) => {
    const requests = await run()
    if (open()) {
      context.problem(box(), `stays expanded after ${label}.`)
      return
    }
    if (!requests.length) {
      context.problem(
        box(),
        `requests no accessibility focus after ${label}; focus returns to the combobox.`
      )
    }
    await activate(box())
  }
  if (context.os === "android") {
    const modal = openModal(context)
    if (modal) {
      await closes("Android's back", () =>
        performWatched(modal, "back", context.act)
      )
    }
    for (const action of ["collapse", "expand"] as const) {
      if (!actionsOf(box()).includes(action)) {
        break
      }
      const requests = await performWatched(box(), action, context.act)
      if (open() !== (action === "expand")) {
        break
      }
      if (!requests.length) {
        context.problem(
          box(),
          `requests no accessibility focus after the ${action} action; the screen reader moves ${action === "expand" ? "into the list" : "back to the combobox"}.`
        )
      }
    }
  } else {
    const escapable = shownNodes(context.root).find(
      (node) => typeof node.props.onAccessibilityEscape === "function"
    )
    if (escapable) {
      await closes("the escape action", () =>
        performWatched(escapable, "escape", context.act)
      )
    } else {
      context.problem(
        box(),
        "opens a list with no view that takes VoiceOver's escape gesture, which closes it."
      )
    }
  }
  if (open()) {
    await activate(box())
  }
}

const menuItemRoles = ["menuitem", "checkbox", "radio"]

const inMenu = (context: Context, node: HostNode) =>
  shownNodes(context.root).some(
    (menu) => roleOf(menu) === "menu" && shownNodes(menu).includes(node)
  )

// APG menu button: opening moves the screen reader in; a checkbox or radio
// item changes its checked state, a submenu item opens it, and any other item,
// back and the escape gesture close it with focus back on the button.
async function menuPattern(context: Context) {
  const menuButton = () =>
    context
      .withRole("button")
      .find(
        (node) =>
          typeof stateOf(node).expanded === "boolean" && !inMenu(context, node)
      )
  if (!menuButton()) {
    context.problem(
      context.root,
      "has no button with an expanded state, so nothing opens a menu (APG menu button)."
    )
    return
  }
  requireName(context, menuButton()!, "menu button")
  if (!isDisabled(menuButton()!)) {
    await checkMenu(
      context,
      () => menuButton()!,
      () => false
    )
  }
}

// `inBar` tells a menubar's triggers, which are menu items too, apart from
// the menu's own items.
async function checkMenu(
  context: Context,
  button: () => HostNode,
  inBar: (node: HostNode) => boolean
) {
  const open = () => stateOf(button()).expanded === true
  const activate = (node: HostNode) =>
    performWatched(node, "activate", context.act)
  if (open()) {
    await activate(button())
  }
  const opening = await activate(button())
  if (!open()) {
    context.problem(
      button(),
      "stays collapsed after the activate action; activating a menu button opens its menu (APG menu button)."
    )
    return
  }
  if (!opening.length) {
    context.problem(
      button(),
      "requests no accessibility focus when it opens its menu; the screen reader moves into it."
    )
  }
  if (!shownNodes(context.root).some((node) => roleOf(node) === "menu")) {
    context.problem(
      context.root,
      "shows no element with the menu role once open (APG menu)."
    )
  }
  // iOS menu items are buttons, so a checkbox and a radio item read alike there.
  const ios = context.os === "ios"
  const items = () =>
    context
      .elements()
      .filter((node) =>
        ios
          ? roleOf(node) === "button" && inMenu(context, node)
          : menuItemRoles.includes(roleOf(node) ?? "") && !inBar(node)
      )
  const isPlain = (node: HostNode) =>
    ios ? stateOf(node).checked === undefined : roleOf(node) === "menuitem"
  if (!items().length) {
    context.problem(
      context.root,
      "shows no menu item, checkbox or radio once open (APG menu)."
    )
    return
  }
  for (const item of items()) {
    requireName(context, item, roleOf(item)!)
  }
  const find = (role: string | undefined, name: string | undefined) =>
    items().find((node) => roleOf(node) === role && nameOf(node) === name)
  for (const item of items()) {
    const role = roleOf(item)
    const name = nameOf(item)
    const before = find(role, name)
    if (!before || isDisabled(before) || isPlain(before)) {
      continue
    }
    const checked = stateOf(before).checked
    // Without the role, only checking an unchecked item is the same for both.
    if (ios && checked === true) {
      continue
    }
    await activate(before)
    const after = find(role, name)
    if (!open()) {
      await activate(button())
    }
    const now =
      (after && stateOf(after).checked) ??
      stateOf(find(role, name) ?? before).checked
    if (role === "checkbox" ? now === checked : now !== true) {
      context.problem(
        before,
        role === "checkbox"
          ? "keeps its checked state after the activate action; a menu checkbox toggles (APG menu)."
          : ios
            ? "isn't checked after the activate action; a menu checkbox or radio checks itself (APG menu)."
            : "isn't checked after the activate action; a menu radio checks itself (APG menu)."
      )
    }
  }
  const submenu = items().find(
    (node) =>
      isPlain(node) &&
      typeof stateOf(node).expanded === "boolean" &&
      !isDisabled(node)
  )
  if (submenu) {
    const name = nameOf(submenu)
    const requests = await activate(submenu)
    const after = items().find((node) => isPlain(node) && nameOf(node) === name)
    if (after && stateOf(after).expanded !== true) {
      context.problem(
        after,
        "stays collapsed after the activate action; an item with a submenu opens it (APG menu)."
      )
    } else if (!requests.length) {
      context.problem(
        submenu,
        "requests no accessibility focus when it opens its submenu; the screen reader moves into it."
      )
    }
  }
  const action = items()
    .reverse()
    .find(
      (node) =>
        isPlain(node) &&
        typeof stateOf(node).expanded !== "boolean" &&
        !isDisabled(node)
    )
  if (action) {
    const requests = await activate(action)
    if (open()) {
      context.problem(
        action,
        "leaves the menu open after the activate action; choosing an item closes it (APG menu)."
      )
    } else if (!requests.length) {
      context.problem(
        button(),
        "requests no accessibility focus after an item closes the menu; focus returns to the menu button."
      )
    }
  }
  if (!open()) {
    await activate(button())
  }
  await closePopup(context, button(), open, activate)
  if (open()) {
    await activate(button())
  }
}

// APG menubar: a row of menu items, each its own element, that open menus.
// One menu is open at a time: activating another trigger while a menu is
// open, when the screen reader can reach it, switches to its menu.
async function menubarPattern(context: Context) {
  const bar = shownNodes(context.root).find(
    (node) => roleOf(node) === "menubar"
  )
  if (!bar) {
    context.problem(
      context.root,
      "has no view with the menubar role, so it isn't a menubar (APG menubar)."
    )
    return
  }
  if (context.elements().includes(bar)) {
    context.problem(
      bar,
      "is one accessible element; each menu's trigger in a menubar is its own, reached by swiping."
    )
    return
  }
  const triggers = () =>
    shownNodes(bar).filter(
      (node) =>
        context.elements().includes(node) &&
        roleOf(node) === (context.os === "ios" ? "button" : "menuitem") &&
        typeof stateOf(node).expanded === "boolean"
    )
  const inBar = (node: HostNode) => triggers().includes(node)
  if (!triggers().length) {
    context.problem(
      bar,
      "holds no menu item with an expanded state, so nothing in it opens a menu (APG menubar)."
    )
    return
  }
  triggers().forEach((trigger) => requireName(context, trigger, "menu item"))
  const enabled = () => triggers().filter((node) => !isDisabled(node))
  if (!enabled().length) {
    return
  }
  const name = nameOf(enabled()[0]!)
  const first = () => triggers().find((node) => nameOf(node) === name)!
  await checkMenu(context, first, inBar)
  const other = enabled().find((node) => nameOf(node) !== name)
  if (!other) {
    return
  }
  const otherName = nameOf(other)
  if (stateOf(first()).expanded !== true) {
    await performWatched(first(), "activate", context.act)
  }
  const reachable = triggers().find((node) => nameOf(node) === otherName)
  if (!reachable) {
    await performWatched(first(), "activate", context.act)
    return
  }
  const requests = await performWatched(reachable, "activate", context.act)
  const after = triggers().find((node) => nameOf(node) === otherName)
  if (stateOf(first()).expanded === true) {
    context.problem(
      first(),
      "stays expanded after another trigger of the menubar opens its menu; a menubar opens one menu at a time (APG menubar)."
    )
  }
  if (after && stateOf(after).expanded !== true) {
    context.problem(
      after,
      "stays collapsed after the activate action while another menu was open; it switches to its own menu (APG menubar)."
    )
  } else if (!requests.length) {
    context.problem(
      reachable,
      "requests no accessibility focus when it switches to its menu; the screen reader moves into it."
    )
  }
  if (after && stateOf(after).expanded === true) {
    await performWatched(after, "activate", context.act)
  }
}

// Back on Android, or the collapse action without a Modal, and iOS's escape
// gesture close the popup a button opened, with focus back on the button.
async function closePopup(
  context: Context,
  button: HostNode,
  open: () => boolean,
  activate: (node: HostNode) => Promise<unknown[]>
) {
  const closes = async (label: string, run: () => Promise<unknown[]>) => {
    const requests = await run()
    if (open()) {
      context.problem(button, `stays expanded after ${label}.`)
      return
    }
    if (!requests.length) {
      context.problem(
        button,
        `requests no accessibility focus after ${label}; focus returns to the button that opened it.`
      )
    }
    await activate(button)
  }
  if (context.os === "android") {
    const modal = openModal(context)
    if (modal) {
      await closes("Android's back", () =>
        performWatched(modal, "back", context.act)
      )
    } else if (actionsOf(button).includes("collapse")) {
      await closes("the collapse action", () =>
        performWatched(button, "collapse", context.act)
      )
    }
    return
  }
  const escapable = shownNodes(context.root)
    .reverse()
    .find((node) => typeof node.props.onAccessibilityEscape === "function")
  if (escapable) {
    await closes("the escape action", () =>
      performWatched(escapable, "escape", context.act)
    )
  } else {
    context.problem(
      button,
      "opens a popup with no view that takes VoiceOver's escape gesture, which closes it."
    )
  }
}

// APG editable combobox with list autocomplete: typing opens the list while
// focus stays in the field, choosing an option fills the field in and closes
// it, and iOS's escape gesture on the list closes it with focus back in the field.
async function editableComboboxPattern(
  context: Context,
  field: () => HostNode
) {
  const open = () => stateOf(field()).expanded === true
  const type = (text: string) =>
    watched(() => field().props.onChangeText?.(text), context.act)
  const opening = async () => {
    const text = (field().props.value as string | undefined) ?? ""
    return [...(await type(`${text}a`)), ...(await type(text))]
  }
  if ((await opening()).length) {
    context.problem(
      field(),
      "requests accessibility focus as typing opens its list; focus stays in the field (APG combobox)."
    )
  }
  if (!open()) {
    context.problem(
      field(),
      "stays collapsed after typing; typing in a combobox opens its list (APG combobox)."
    )
    return
  }
  if (openModal(context)) {
    context.problem(
      field(),
      "opens its list in a Modal, which takes the screen reader and the keyboard from the field."
    )
  }
  if (!optionsOf(context).length) {
    context.problem(
      context.root,
      "shows no option once open; an option is a button with a selected state."
    )
    return
  }
  for (const option of optionsOf(context)) {
    requireName(context, option, "option")
  }
  const target = optionsOf(context).find((node) => !isDisabled(node))
  if (target) {
    const name = nameOf(target)
    await performWatched(target, "activate", context.act)
    if (open()) {
      context.problem(field(), "stays expanded after an option is chosen.")
    } else if (field().props.value !== name) {
      context.problem(
        field(),
        `shows "${field().props.value}" after "${name}" was chosen; choosing an option fills the field in (APG combobox).`
      )
    }
  }
  if (context.os === "android") {
    return
  }
  if (!open()) {
    await opening()
  }
  const escapable = shownNodes(context.root).find(
    (node) => typeof node.props.onAccessibilityEscape === "function"
  )
  if (!escapable) {
    context.problem(
      field(),
      "opens a list with no view that takes VoiceOver's escape gesture, which closes it."
    )
    return
  }
  const requests = await performWatched(escapable, "escape", context.act)
  if (open()) {
    context.problem(field(), "stays expanded after the escape action.")
  } else if (!requests.length) {
    context.problem(
      field(),
      "requests no accessibility focus after the escape action; focus returns to the field."
    )
  }
}

// APG combobox with an inline listbox that never closes. TalkBack would offer
// to collapse an expanded field, so on Android it reports no expanded state.
async function commandPattern(context: Context) {
  const field = () => context.withRole("combobox")[0]
  if (!field() || field().type !== "TextInput") {
    context.problem(
      context.root,
      "has no TextInput with the combobox role, so it has no search field (APG combobox)."
    )
    return
  }
  requireName(context, field(), "combobox")
  const { expanded } = stateOf(field())
  if (context.os === "ios" && expanded !== true) {
    context.problem(
      field(),
      "isn't expanded; its list is always shown (APG combobox)."
    )
  }
  if (context.os === "android" && expanded !== undefined) {
    context.problem(
      field(),
      "has an expanded state, from which TalkBack offers a collapse its list never does."
    )
  }
  const shown = () => optionsOf(context)
  if (!shown().length) {
    context.problem(
      context.root,
      "shows no command; a command is a button with a selected state, shown without typing."
    )
    return
  }
  for (const option of shown()) {
    requireName(context, option, "option")
  }
  if (isDisabled(field())) {
    return
  }
  const type = (text: string) =>
    watched(() => field().props.onChangeText?.(text), context.act)
  const text = (field().props.value as string | undefined) ?? ""
  const requests = [...(await type(`${text}a`)), ...(await type(text))]
  if (requests.length) {
    context.problem(
      field(),
      "requests accessibility focus as typing filters the list; focus stays in the field (APG combobox)."
    )
  }
  if (!shown().length) {
    context.problem(
      context.root,
      "shows no command once typing is taken back; the list shows every command again."
    )
    return
  }
  const target = shown().find((node) => !isDisabled(node))
  if (target) {
    await performWatched(target, "activate", context.act)
    if (!field() || !shown().length) {
      context.problem(
        context.root,
        "hides its field or its list once a command runs; the list never closes."
      )
      return
    }
  }
  if (context.os === "android") {
    return
  }
  await type("a")
  if (typeof field().props.onAccessibilityEscape !== "function") {
    context.problem(
      field(),
      "takes no VoiceOver escape gesture while it has text; escape empties it."
    )
  } else {
    await performWatched(field(), "escape", context.act)
    if (field().props.value) {
      context.problem(
        field(),
        `still shows "${field().props.value}" after the escape action; escape empties the field.`
      )
    }
  }
  await type(text)
}

// Suggestions opened by a trigger typed in a text field: focus stays in the
// field while the list opens, choosing an option writes it into the text,
// and iOS's escape gesture on the list closes it with focus back in the field.
async function triggerMenuPattern(context: Context) {
  const field = () => textFieldsIn(context.root)[0]
  if (!field()) {
    context.problem(context.root, "has no text field to type a trigger in.")
    return
  }
  requireName(context, field(), "text field")
  const isCombobox = roleOf(field()) === "combobox"
  const open = () => optionsOf(context).length > 0
  if (isCombobox && typeof stateOf(field()).expanded !== "boolean") {
    context.problem(
      field(),
      "has no expanded state; a single-line field with the combobox role says whether its list is open (APG combobox)."
    )
  }
  const text = () => (field().props.value as string | undefined) ?? ""
  const start = text()
  const type = (next: string) =>
    watched(() => field().props.onChangeText?.(next), context.act)
  let requests: unknown[] = []
  let typed = ""
  for (const trigger of ["@", "/", "#", ":"]) {
    typed = `${start}${trigger}`
    requests = await type(typed)
    if (open()) {
      break
    }
    await type(start)
  }
  if (!open()) {
    context.problem(
      field(),
      "shows no option after a trigger is typed; an option is a button with a selected state."
    )
    return
  }
  if (requests.length) {
    context.problem(
      field(),
      "requests accessibility focus as typing opens its list; focus stays in the field."
    )
  }
  if (isCombobox && stateOf(field()).expanded !== true) {
    context.problem(field(), "stays collapsed while its list is open.")
  }
  if (openModal(context)) {
    context.problem(
      field(),
      "opens its list in a Modal, which takes the screen reader and the keyboard from the field."
    )
  }
  for (const option of optionsOf(context)) {
    requireName(context, option, "option")
  }
  if (context.os === "ios") {
    const escapable = shownNodes(context.root).find(
      (node) => typeof node.props.onAccessibilityEscape === "function"
    )
    if (!escapable) {
      context.problem(
        field(),
        "opens a list with no view that takes VoiceOver's escape gesture, which closes it."
      )
    } else {
      const escaping = await performWatched(escapable, "escape", context.act)
      if (open()) {
        context.problem(field(), "stays open after the escape action.")
      } else if (!escaping.length) {
        context.problem(
          field(),
          "requests no accessibility focus after the escape action; focus returns to the field."
        )
      }
      await type(start)
      await type(typed)
    }
  }
  if (!open()) {
    return
  }
  const before = text()
  const target = optionsOf(context).find((node) => !isDisabled(node))
  if (target) {
    await performWatched(target, "activate", context.act)
    if (text() === before) {
      context.problem(
        field(),
        "keeps its text after an option is chosen; choosing an option writes it in."
      )
    }
  }
}

const patterns: Record<NativePattern, (context: Context) => Promise<void>> = {
  accordion: (context) => checkExpandable(context, "accordion"),
  alertdialog: (context) => dialogPattern(context, "alert dialog"),
  button: buttonPattern,
  calendar: calendarPattern,
  carousel: carouselPattern,
  checkbox: checkboxPattern,
  combobox: comboboxPattern,
  command: commandPattern,
  "date-picker": datePickerPattern,
  dialog: (context) => dialogPattern(context, "dialog"),
  disclosure: (context) => checkExpandable(context, "disclosure"),
  "file-input": fileInputPattern,
  "hover-card": hoverCardPattern,
  img: imgPattern,
  listbox: listboxPattern,
  menu: menuPattern,
  menubar: menubarPattern,
  meter: (context) => barPattern(context, "meter"),
  pagination: paginationPattern,
  progressbar: (context) => barPattern(context, "progressbar"),
  "radio-group": radioGroupPattern,
  "scroll-area": scrollAreaPattern,
  separator: separatorPattern,
  slider: adjustablePattern("slider"),
  switch: switchPattern,
  tabs: tabsPattern,
  textbox: textboxPattern,
  timeline: timelinePattern,
  toast: toastPattern,
  toolbar: toolbarPattern,
  tooltip: tooltipPattern,
  tree: treePattern,
  treegrid: treegridPattern,
  "trigger-menu": triggerMenuPattern,
  "window-splitter": adjustablePattern("window splitter"),
}

// The actions each OS's screen reader offers past activation: VoiceOver's
// escape gesture on iOS, TalkBack's expand and collapse on Android.
const osActions = { ios: ["escape"], android: ["expand", "collapse"] } as const

const hasAction = (node: HostNode, action: Action) =>
  action === "escape"
    ? typeof node.props.onAccessibilityEscape === "function"
    : actionsOf(node).includes(action)

async function checkActions(context: Context) {
  for (const action of osActions[context.os]) {
    const elements = context.elements()
    for (const node of elements.filter((node) => hasAction(node, action))) {
      // An earlier action can take this one away, like a field's expand from its
      // list's button, or remove the element, like a branch inside a collapsed one.
      if (
        isDisabled(node) ||
        !hasAction(node, action) ||
        !context.elements().includes(node)
      ) {
        continue
      }
      // Content shown or hidden before it can move it among the elements.
      const peers = () => context.withRole(roleOf(node) ?? "")
      const index = peers().indexOf(node)
      // Content can also show between its peers, like a menu rendered in
      // place after its trigger, so a uniquely named one is found by name.
      const named = () =>
        peers().filter((peer) => nameOf(peer) === nameOf(node))
      const unique = named().length === 1
      const requests = await performWatched(node, action, context.act)
      const after = (unique && named()[0]) || peers()[index]
      const outcome =
        action === "expand"
          ? stateOf(after ?? node).expanded === true
          : action === "collapse"
            ? stateOf(after ?? node).expanded === false
            : after !== node
      if (!outcome) {
        context.problem(
          node,
          action === "escape"
            ? "stays open after the escape action."
            : `isn't ${action}ed after the ${action} action.`
        )
      }
      // A disclosure keeps focus on its button; a popup moves it in and back.
      if (action === "escape" && !requests.length) {
        context.problem(
          node,
          "requests no accessibility focus after the escape action; closing moves the screen reader's focus back."
        )
      }
    }
  }
}

/**
 * Checks a rendered native widget against its WAI-ARIA pattern, as a screen
 * reader user meets it on `os`, and throws one error that lists every
 * problem, or returns nothing when there are none. `root` is a live host
 * node, like React Native Testing Library's `screen.container`.
 *
 * It checks roles, required states, names, one accessible element per item
 * and hidden content, then performs the pattern's accessibility actions and
 * reads the state after each: activate everywhere, escape on iOS, expand and
 * collapse on Android. Escape must request accessibility focus.
 * It imports no renderer: pass your renderer's `act` so each action renders.
 *
 * @example
 * await render(<Switch aria-label="Wi-Fi"><SwitchThumb /></Switch>)
 * const os = Platform.OS === "android" ? "android" : "ios"
 * await checkPattern(screen.container, "switch", { os, act })
 *
 * @experimental
 */
async function checkPattern(
  root: HostNode,
  pattern: NativePattern,
  options: CheckOptions
) {
  const check = patterns[pattern]
  if (!check) {
    throw new Error(
      `checkPattern doesn't support "${pattern}" on native yet. It supports ${Object.keys(patterns).join(", ")}.`
    )
  }
  const context = createContext(root, options)
  for (const { node, problem } of readTree(root, options.os).problems) {
    context.problem(node, problem)
  }
  await check(context)
  await checkActions(context)
  const { problems } = context
  if (!problems.length) {
    return
  }
  const count = `${problems.length} problem${problems.length === 1 ? "" : "s"}`
  throw new Error(
    `checkPattern found ${count} with the ${pattern} pattern on ${options.os}:\n${problems.map((problem) => `- ${problem}`).join("\n")}`
  )
}

export { checkPattern, type NativePattern }
