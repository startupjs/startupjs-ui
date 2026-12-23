// Web only: moving the focus back to the dropdown's trigger when its menu
// closes. The nodes are DOM elements; `doc` is the document.

interface FocusDocument {
  activeElement: any
  body: any
}

// Whether the dropdown may move the focus back to its trigger: only when the
// focus is nowhere (on the page itself, or on an element that has left the
// page), on the trigger or in the menu. When an item's action has put the
// focus on another element (a field of a dialog the item opened), it stays
// there.
export function canMoveFocus ({ doc, trigger, menuNode }: {
  doc: FocusDocument
  trigger?: any
  menuNode?: any
}): boolean {
  const active = doc.activeElement
  if (!active || active === doc.body || !active.isConnected) return true
  if (trigger && (trigger === active || trigger.contains?.(active))) return true
  return !!menuNode?.contains?.(active)
}

// Where the focus goes at the end of the menu's close, called before the menu
// leaves the page. Focus inside the menu goes to the trigger at once: put off
// to the next frame, it would sit on the page for a frame once the menu is
// removed with it, and a modal that opens in that frame and moves the focus
// into itself when it finds none inside would take it to its first control.
// Focus anywhere else goes back in the next frame, if it may then
// (canMoveFocus): an item's action may still move it before that.
// `getTrigger()`: the trigger's node, read when it is focused; `nextFrame`:
// requestAnimationFrame. Returns when the focus moved, or will.
export function focusTriggerAfterClose ({ doc, getTrigger, menuNode, nextFrame }: {
  doc: FocusDocument
  getTrigger: () => any
  menuNode?: any
  nextFrame: (callback: () => void) => unknown
}): 'now' | 'nextFrame' {
  const active = doc.activeElement
  if (active && menuNode?.contains?.(active)) {
    getTrigger()?.focus?.()
    return 'now'
  }
  nextFrame(() => {
    const trigger = getTrigger()
    if (canMoveFocus({ doc, trigger, menuNode })) trigger?.focus?.()
  })
  return 'nextFrame'
}
