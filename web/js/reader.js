// What a screen reader finds in place of the pixels: an element for each thing the toolkit describes, kept in step with its
// updates. Pressing one presses the control it stands for. The browser finds words in it too, and marks them over the pixels.

const ROLES = [
  'group', 'grid', 'group', 'list', 'listitem', 'heading', null, 'button', 'textbox', 'switch', 'dialog', 'group', 'radio', 'img', null,
  'tab', 'tablist', 'menu', 'menuitem',
  'checkbox', 'radio', 'radiogroup', 'slider', 'combobox', 'listbox', 'option', 'progressbar', 'alert', 'status', 'navigation', 'main', 'tabpanel', 'tree', 'treeitem',
]
const LABEL = 6, SWITCH = 9, BUTTON = 7, DIALOG = 10, FIELD = 8, RADIO_BUTTON = 12, LINK = 14, TAB = 15, ENTRY = 18
const CHECKBOX = 19, RADIO = 20, SLIDER = 22, OPTION = 25, PROGRESS = 26, TREEITEM = 33
const CHECKED = 1, EXPANDED = 2, SELECTED = 4, DISABLED = 8, SELECTABLE = 16, READ_ONLY = 32, FOLDED = 64

let trees = 0, pen = null

// Where a link leads, or null for an address no link should have.
function leads(to) {
  try { return /^(https?|mailto|tel):$/.test(new URL(to, location).protocol) ? to : null } catch { return null }
}

// First numeric amount in a formatted value such as "65%" or "$1,800", or null.
function amount(text) {
  const m = text?.match(/-?\d[\d,]*(?:\.\d+)?/)
  if (!m) return null
  const n = Number(m[0].replace(/,/g, ''))
  return Number.isFinite(n) ? String(n) : null
}

// Lays the words of `e` where the pixels have them, near enough for what the browser marks as it finds them: as many lines as fill the
// box, and none longer than it.
function lay(e, words, w, h) {
  const as = `${words}\n${w}\n${h}`
  if (e.laid === as) return
  e.laid = as
  // A line is about one and a half times its letters high, and a letter half as wide as it is high.
  const n = words.length || 1, lines = Math.max(1, Math.round(h / (Math.sqrt((w * h) / (n * 0.75)) * 1.5))), line = h / lines, size = line / 1.5
  let gap = 0
  if (lines === 1) {
    pen ??= new OffscreenCanvas(1, 1).getContext('2d')
    pen.font = `${size}px sans-serif`
    gap = Math.min(0, (w - pen.measureText(words).width) / n)
  }
  Object.assign(e.style, { fontSize: `${size}px`, lineHeight: `${line}px`, whiteSpace: lines === 1 ? 'pre' : 'pre-line', letterSpacing: `${gap}px` })
}

// Whether a press on a link is the browser's: one with the wheel, or with a key that asks for another tab or window.
export const theirs = e => e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey

// `into` is laid over the canvas, `field` has the keyboard, and `act(id, what)` sends 1 to press or 2 to focus.
export function reader(into, field, act) {
  const root = document.createElement('div'), polite = document.createElement('div'), loud = document.createElement('div'), nodes = new Map(), name = `rakt-${++trees}-`
  root.id = `${name}tree`
  root.style.cssText = 'position:absolute;inset:0;overflow:hidden;color:transparent;forced-color-adjust:none;font-family:sans-serif;pointer-events:none;cursor:default'
  const liveCss = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'
  polite.setAttribute('aria-live', 'polite')
  polite.setAttribute('aria-atomic', 'true')
  polite.style.cssText = liveCss
  loud.setAttribute('aria-live', 'assertive')
  loud.setAttribute('aria-atomic', 'true')
  loud.style.cssText = liveCss
  into.append(root, polite, loud)
  root.addEventListener('click', e => {
    const at = e.target.closest('a[data-id]') ?? e.target.closest('[data-id]')
    // A link opened in another tab is the browser's to open.
    if (!at || (at.href && theirs(e))) return
    e.preventDefault()
    // The mouse has pressed it on the pixels already.
    if (!e.detail || !at.href) act(BigInt(at.dataset.id), 1)
  })

  const set = (e, attribute, value) => { if (value === null) e.removeAttribute(attribute); else if (e.getAttribute(attribute) !== value) e.setAttribute(attribute, value) }

  function update(d, n, gone, text, focus, scale) {
    for (const id of gone) { nodes.get(id)?.remove(); nodes.delete(id) }
    const told = []
    for (let i = 0; i < n; i++) {
      const o = i * 64, u = at => d.getUint32(o + at, true), f = at => d.getFloat32(o + at, true) * scale
      const id = d.getBigUint64(o, true), role = d.getUint8(o + 56), flags = d.getUint8(o + 57)
      const label = text(u(32), u(36)), value = text(u(40), u(44))
      const to = role === LINK && !(flags & DISABLED) ? leads(text(u(60), d.getUint16(o + 58, true))) : null, tag = to === null ? 'DIV' : 'A'
      const was = nodes.get(id)
      let e = was
      if (e?.tagName !== tag) {
        nodes.set(id, e = document.createElement(tag))
        e.id = name + id
        e.dataset.id = id
        e.style.position = 'absolute'
        // Real links lie open to the mouse, for the browser to say where they lead and to open them elsewhere.
        if (to !== null) { e.style.cssText += ';pointer-events:auto;cursor:inherit;color:inherit;text-decoration:none;outline:0'; e.draggable = false; e.tabIndex = -1 }
        if (was) { e.append(...was.childNodes); was.replaceWith(e) }
      }
      if (to !== null) set(e, 'href', to)
      const chosen = !!(flags & (CHECKED | SELECTED))
      const checkable = role === SWITCH || role === RADIO_BUTTON || role === CHECKBOX || role === RADIO
      const valued = role === SLIDER || role === PROGRESS
      // A box nobody named only holds others together. A link that leads nowhere the browser knows is still one.
      set(e, 'role', role === 0 && !label && !value ? null : role === LINK ? (to === null ? 'link' : null) : role === ENTRY && flags & CHECKED ? 'menuitemcheckbox' : ROLES[role] ?? null)
      if (role === LABEL) { if (e.firstChild?.nodeType !== 3 || e.firstChild.data !== label) e.textContent = label }
      // What a control is described with comes as its value; only a field has a value besides.
      else set(e, 'aria-label', label || (role !== FIELD && value) || null)
      if (role === FIELD && !e.children.length && e.textContent !== value) e.textContent = value
      set(e, 'aria-description', role !== FIELD && !valued && label && value ? value : null)
      set(e, 'aria-valuetext', valued && value ? value : null)
      set(e, 'aria-valuenow', valued ? amount(value || label) : null)
      set(e, 'aria-checked', checkable ? (role === CHECKBOX && !(flags & CHECKED) && value === 'mixed' ? 'mixed' : String(chosen)) : role === ENTRY && flags & CHECKED ? 'true' : null)
      set(e, 'aria-pressed', role === BUTTON && flags & CHECKED ? 'true' : null)
      // A plain button that has opened something once is known to; the rest say so themselves while they are shut.
      if (flags & EXPANDED) e.opens = true
      set(e, 'aria-expanded', flags & EXPANDED ? 'true' : flags & FOLDED || e.opens ? 'false' : null)
      set(e, 'aria-current', role === LINK && chosen ? 'page' : null)
      set(e, 'aria-selected', role === TAB || role === OPTION || role === TREEITEM ? String(chosen) : role === LINK || checkable ? null : flags & SELECTABLE ? String(!!(flags & SELECTED)) : null)
      set(e, 'aria-disabled', flags & DISABLED ? 'true' : null)
      set(e, 'aria-readonly', role === FIELD && flags & READ_ONLY ? 'true' : null)
      set(e, 'aria-modal', role === DIALOG ? 'true' : null)
      set(e, 'aria-posinset', u(52) ? String(u(48)) : null)
      set(e, 'aria-setsize', u(52) ? String(u(52)) : null)
      if (role === LABEL) { set(e, 'dir', 'auto'); lay(e, label, f(24), f(28)) }
      Object.assign(e.style, { left: `${f(16)}px`, top: `${f(20)}px`, width: `${f(24)}px`, height: `${f(28)}px` })
      told.push([e, d.getBigUint64(o + 8, true)])
    }
    // Parents may come after their children in one update.
    for (const [e, parent] of told) { const to = nodes.get(parent) ?? root; if (e.parentNode !== to) to.append(e) }
    if (focus !== null) {
      const target = nodes.get(focus)
      set(field, 'aria-activedescendant', target ? name + focus : null)
      set(field, 'role', target && target.getAttribute('role') !== 'textbox' ? 'application' : null)
    }
  }
  // The mouse's arrow over the links, and what a finger does on them, are the canvas's.
  update.style = root.style
  update.say = (what, isPolite) => {
    const region = isPolite ? polite : loud
    // Clear then re-insert on the next frame so identical consecutive messages are still announced.
    region.textContent = ''
    requestAnimationFrame(() => { region.textContent = what })
  }
  // What stands in the text field that has the keyboard, where it is one of the tree's.
  update.value = () => {
    const e = document.getElementById(field.getAttribute('aria-activedescendant'))
    return e?.getAttribute('role') === 'textbox' ? e.textContent : null
  }
  return update
}
