import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canMoveFocus, focusTriggerAfterClose } from '../helpers/focusTriggerAfterClose.ts'

// A node of a small DOM: `contains` walks its children, `focus` makes it the
// document's active element, `isConnected` says whether it is on the page
function createNode (doc, name, children = []) {
  const node = {
    name,
    children,
    isConnected: true,
    contains (other) {
      return other === node || node.children.some(child => child.contains(other))
    },
    focus () {
      doc.activeElement = node
    }
  }
  return node
}

function createPage () {
  const doc = { activeElement: null, body: null }
  doc.body = createNode(doc, 'body')
  doc.activeElement = doc.body
  const triggerLabel = createNode(doc, 'trigger label')
  const trigger = createNode(doc, 'trigger', [triggerLabel])
  const option = createNode(doc, 'option')
  const menuNode = createNode(doc, 'menu', [option])
  const dialogField = createNode(doc, 'dialog field')
  return { doc, trigger, triggerLabel, option, menuNode, dialogField }
}

// requestAnimationFrame, run by hand
function createFrames () {
  const queue = []
  return {
    nextFrame: callback => { queue.push(callback) },
    run () {
      while (queue.length) queue.shift()()
    },
    get pending () {
      return queue.length
    }
  }
}

test('canMoveFocus: focus nowhere may move', () => {
  const { doc, trigger, menuNode } = createPage()
  doc.activeElement = null
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), true, 'no active element')
  doc.activeElement = doc.body
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), true, 'the page itself')
})

test('canMoveFocus: focus on an element that left the page may move', () => {
  const { doc, trigger, menuNode, dialogField } = createPage()
  dialogField.focus()
  dialogField.isConnected = false
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), true)
})

test('canMoveFocus: focus on the trigger, or inside it, may move', () => {
  const { doc, trigger, triggerLabel, menuNode } = createPage()
  trigger.focus()
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), true, 'the trigger')
  triggerLabel.focus()
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), true, 'inside the trigger')
})

test('canMoveFocus: focus in the menu may move', () => {
  const { doc, trigger, option, menuNode } = createPage()
  option.focus()
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), true)
})

test('canMoveFocus: focus an item put on another live element stays there', () => {
  const { doc, trigger, menuNode, dialogField } = createPage()
  dialogField.focus()
  assert.equal(canMoveFocus({ doc, trigger, menuNode }), false)
  assert.equal(canMoveFocus({ doc, menuNode }), false, 'no trigger')
  assert.equal(canMoveFocus({ doc, trigger }), false, 'no menu')
  assert.equal(canMoveFocus({ doc, trigger: {}, menuNode: {} }), false, 'nodes without contains')
})

test('focusTriggerAfterClose: focus in the menu goes to the trigger at once', () => {
  const { doc, trigger, option, menuNode } = createPage()
  const frames = createFrames()
  option.focus()
  const when = focusTriggerAfterClose({ doc, getTrigger: () => trigger, menuNode, nextFrame: frames.nextFrame })
  assert.equal(when, 'now')
  assert.equal(doc.activeElement, trigger)
  assert.equal(frames.pending, 0, 'nothing put off')
})

test('focusTriggerAfterClose: focus in the menu with no trigger node stays put', () => {
  const { doc, option, menuNode } = createPage()
  const frames = createFrames()
  option.focus()
  assert.equal(focusTriggerAfterClose({ doc, getTrigger: () => null, menuNode, nextFrame: frames.nextFrame }), 'now')
  assert.equal(doc.activeElement, option)
  assert.equal(focusTriggerAfterClose({ doc, getTrigger: () => ({}), menuNode, nextFrame: frames.nextFrame }), 'now', 'a trigger that can\'t take focus')
  assert.equal(doc.activeElement, option)
})

test('focusTriggerAfterClose: focus on the page goes back in the next frame', () => {
  const { doc, trigger, menuNode } = createPage()
  const frames = createFrames()
  const when = focusTriggerAfterClose({ doc, getTrigger: () => trigger, menuNode, nextFrame: frames.nextFrame })
  assert.equal(when, 'nextFrame')
  assert.equal(doc.activeElement, doc.body, 'not yet')
  frames.run()
  assert.equal(doc.activeElement, trigger)
})

test('focusTriggerAfterClose: an item\'s action that moves the focus before the next frame keeps it', () => {
  const { doc, trigger, menuNode, dialogField } = createPage()
  const frames = createFrames()
  assert.equal(focusTriggerAfterClose({ doc, getTrigger: () => trigger, menuNode, nextFrame: frames.nextFrame }), 'nextFrame')
  dialogField.focus()
  frames.run()
  assert.equal(doc.activeElement, dialogField)
})

test('focusTriggerAfterClose: the trigger is read when it is focused', () => {
  const { doc, trigger, menuNode } = createPage()
  const frames = createFrames()
  let current = null
  focusTriggerAfterClose({ doc, getTrigger: () => current, menuNode, nextFrame: frames.nextFrame })
  current = trigger
  frames.run()
  assert.equal(doc.activeElement, trigger)
})

test('focusTriggerAfterClose: no menu node and no trigger node change nothing', () => {
  const { doc } = createPage()
  const frames = createFrames()
  assert.equal(focusTriggerAfterClose({ doc, getTrigger: () => undefined, nextFrame: frames.nextFrame }), 'nextFrame')
  frames.run()
  assert.equal(doc.activeElement, doc.body)
  doc.activeElement = null
  assert.equal(focusTriggerAfterClose({ doc, getTrigger: () => ({}), nextFrame: frames.nextFrame }), 'nextFrame', 'no active element, a trigger that can\'t take focus')
  frames.run()
  assert.equal(doc.activeElement, null)
})
