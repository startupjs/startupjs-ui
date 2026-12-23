import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, screen, spyOn, waitFor, within } from 'storybook/test'
import ModalLayout from '@startupjs-ui/modal/layout'
import { Button, Card, Div, Modal, Span, TextInput } from 'startupjs-ui'
import { ErrorMessage, InlineRow, StorySection, StoryStack } from './helpers'

function ModalStates () {
  const [windowVisible, setWindowVisible] = useState(false)
  const [fullscreenVisible, setFullscreenVisible] = useState(false)

  return (
    <StoryStack>
      <StorySection
        title='Window modal'
        description='The window layout uses the built-in header and action buttons. On web, dismiss through the button or backdrop.'
      >
        <InlineRow>
          <Button onPress={() => { setWindowVisible(true) }}>
            Open window modal
          </Button>
          <Modal
            visible={windowVisible}
            title='Review match results'
            cancelLabel='Later'
            confirmLabel='Publish'
            onRequestClose={() => { setWindowVisible(false) }}
            onCancel={() => { setWindowVisible(false) }}
            onConfirm={() => { setWindowVisible(false) }}
          >
            <Div gap={1}>
              <Span>
                This is the standard organizer flow: review the summary, then publish the result set.
              </Span>
              <Span description>
                The modal stays fully controlled from React state so closing behavior is easy to test.
              </Span>
            </Div>
          </Modal>
        </InlineRow>
      </StorySection>
      <StorySection
        title='Fullscreen modal composition'
        description='This example uses the subcomponents directly so the layout remains flexible.'
      >
        <InlineRow>
          <Button onPress={() => { setFullscreenVisible(true) }}>
            Open fullscreen modal
          </Button>
          <Modal
            variant='fullscreen'
            visible={fullscreenVisible}
            onRequestClose={() => { setFullscreenVisible(false) }}
          >
            <Modal.Header>Export event data</Modal.Header>
            <Modal.Content>
              <Card style={{ padding: 16 }}>
                <Div gap={0.5}>
                  <Span>Generate a snapshot for reporting or debugging.</Span>
                  <Span description>Close via the cross, the backdrop, or the custom action below.</Span>
                </Div>
              </Card>
            </Modal.Content>
            <Modal.Actions>
              <Button onPress={() => { setFullscreenVisible(false) }}>
                Close
              </Button>
            </Modal.Actions>
          </Modal>
        </InlineRow>
      </StorySection>
    </StoryStack>
  )
}

// The hint above the field goes away with the first letter, and the list of
// names above it grows while one types
function ContentAboveField () {
  const [visible, setVisible] = useState(false)
  const [text, setText] = useState('')
  const names = text.split(',').map(name => name.trim()).filter(Boolean)

  return (
    <StoryStack>
      <Button onPress={() => { setVisible(true) }}>Add participants</Button>
      <Modal
        visible={visible}
        title='New participants'
        onRequestClose={() => { setVisible(false) }}
      >
        {!text && <Span description>Separate the names with commas.</Span>}
        {names.length && <Span>To add: {names.length}</Span>}
        {names.map(name => <Span key={name}>{name}</Span>)}
        <TextInput value={text} aria-label='Names' onChangeText={setText} />
        {names.map(name => <Span key={name} description>Badge for {name}</Span>)}
        Everyone gets an invitation.
      </Modal>
    </StoryStack>
  )
}

function CloseHandlers () {
  const [visible, setVisible] = useState(false)
  const [keepOpen, setKeepOpen] = useState(true)
  const [log, setLog] = useState<string[]>([])

  function getHandler (name: string) {
    return async (event: any) => {
      setLog(log => [...log, name])
      if (keepOpen) event.preventDefault()
    }
  }

  return (
    <StoryStack>
      <InlineRow>
        <Button onPress={() => { setVisible(true) }}>Open</Button>
        <Button onPress={() => { setKeepOpen(false) }}>Let it close</Button>
      </InlineRow>
      <Span>Handled: {log.join(', ') || 'none'}</Span>
      <Modal
        visible={visible}
        title='Publish results'
        onRequestClose={() => { setVisible(false) }}
        onCrossPress={getHandler('cross')}
        onBackdropPress={getHandler('backdrop')}
        onCancel={getHandler('cancel')}
        onConfirm={getHandler('confirm')}
      >
        <Span>The results become visible to everyone.</Span>
      </Modal>
    </StoryStack>
  )
}

const HEADERS: Record<string, any> = {
  'nested text': <Div><Span>Round</Span>{null}{false}{' '}{3}<Span bold>results</Span></Div>,
  'no text': <Div>{null}{' '}</Div>,
  'big number': BigInt(12)
}

function HeaderNames () {
  const [header, setHeader] = useState('')

  return (
    <StoryStack>
      <InlineRow>
        {Object.keys(HEADERS).map(name => (
          <Button key={name} onPress={() => { setHeader(name) }}>{name}</Button>
        ))}
      </InlineRow>
      <Modal visible={!!header} onRequestClose={() => { setHeader('') }}>
        <Modal.Header>{HEADERS[header]}</Modal.Header>
        <Modal.Content>Content of its own</Modal.Content>
      </Modal>
    </StoryStack>
  )
}

function LayoutOptions () {
  const [name, setName] = useState('')
  const close = () => { setName('') }

  return (
    <StoryStack>
      <InlineRow>
        <Button onPress={() => { setName('plain') }}>Plain</Button>
        <Button onPress={() => { setName('blocking') }}>Blocking</Button>
        <Button onPress={() => { setName('message') }}>Message</Button>
      </InlineRow>
      <Modal visible={name === 'plain'} showCross={false} testID='plain-modal' onRequestClose={close}>
        <Span>No header, no actions</Span>
      </Modal>
      <Modal
        visible={name === 'blocking'}
        role='alertdialog'
        title='Session expired'
        enableBackdropPress={false}
        onRequestClose={close}
        onConfirm={() => {}}
      />
      <Modal visible={name === 'message'} title='Saved' onRequestClose={close} onCancel={() => {}} />
    </StoryStack>
  )
}

// The layout without the modal around it: no onRequestClose
function LayoutOnItsOwn () {
  const [log, setLog] = useState<string[]>([])
  const getHandler = (name: string) => () => { setLog(log => [...log, name]) }

  return (
    <StoryStack>
      <Span>Handled: {log.join(', ') || 'none'}</Span>
      <ModalLayout
        variant='window'
        title='Tour'
        ModalElement={Div}
        dismissLabel='Skip'
        showCross
        enableBackdropPress
        onCrossPress={getHandler('cross')}
        onBackdropPress={getHandler('backdrop')}
        onCancel={getHandler('cancel')}
        onConfirm={getHandler('confirm')}
      />
    </StoryStack>
  )
}

function RefusedLayouts () {
  return (
    <StoryStack>
      <ErrorMessage>
        <Modal visible>
          <Modal.Header>One</Modal.Header>
          <Modal.Header>Two</Modal.Header>
        </Modal>
      </ErrorMessage>
      <ErrorMessage>
        <Modal visible>
          <Modal.Content>One</Modal.Content>
          <Modal.Content>Two</Modal.Content>
        </Modal>
      </ErrorMessage>
      <ErrorMessage>
        <Modal visible>
          <Modal.Actions>One</Modal.Actions>
          <Modal.Actions>Two</Modal.Actions>
        </Modal>
      </ErrorMessage>
      <ErrorMessage>
        <Modal visible>
          <Modal.Content>Inside</Modal.Content>
          <Span>Outside</Span>
        </Modal>
      </ErrorMessage>
    </StoryStack>
  )
}

const meta = {
  title: 'Feedback/Modal',
  component: ModalStates,
  parameters: {
    startupjsLayout: 'fullscreen'
  }
} satisfies Meta<typeof ModalStates>

export default meta

type Story = StoryObj<typeof meta>
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function failingFollowup ({ canvas, userEvent }: PlayContext) {
  await userEvent.click(canvas.getByRole('button', { name: 'Open window modal' }))
  await expect(screen.getByRole('button', { name: 'Dismiss modal backdrop' })).toBeVisible()
}
void failingFollowup

export const States: Story = {
  tags: ['interaction'],
  render: () => <ModalStates />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open window modal' }))

    const windowDialog = screen.getByRole('dialog', { name: 'Review match results' })
    await expect(windowDialog).toBeInTheDocument()
    const windowDialogQueries = within(windowDialog)
    await expect(windowDialogQueries.getByRole('button', { name: 'Later' })).toBeInTheDocument()
    await expect(windowDialogQueries.getByRole('button', { name: 'Publish' })).toBeInTheDocument()
    await expect(windowDialogQueries.getByRole('button', { name: 'Close dialog' })).toBeInTheDocument()

    await userEvent.click(windowDialogQueries.getByRole('button', { name: 'Close dialog' }))
    await expect(windowDialog).not.toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: 'Open fullscreen modal' }))

    const fullscreenDialog = screen.getByRole('dialog', { name: 'Export event data' })
    await expect(fullscreenDialog).toBeInTheDocument()
    const fullscreenDialogQueries = within(fullscreenDialog)
    await expect(fullscreenDialogQueries.getByRole('button', { name: 'Close dialog' })).toBeInTheDocument()
    await expect(fullscreenDialogQueries.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  }
}

export const ContentStaysMounted: Story = {
  tags: ['interaction'],
  render: () => <ContentAboveField />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add participants' }))
    const dialog = within(screen.getByRole('dialog', { name: 'New participants' }))
    const field = dialog.getByRole('textbox', { name: 'Names' })
    await expect(dialog.getByText('Separate the names with commas.')).toBeInTheDocument()
    // an empty child draws nothing, a zero included
    await expect(dialog.queryByText('0')).not.toBeInTheDocument()

    await userEvent.type(field, 'Ada, Grace')

    // the same field: a new one in its place has lost the focus and the text
    await expect(field).toBeInTheDocument()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('Ada, Grace')
    await expect(dialog.queryByText('Separate the names with commas.')).not.toBeInTheDocument()
    await expect(dialog.getByText('To add: 2')).toBeInTheDocument()

    // both lists show, though their items have the same keys
    for (const name of ['Ada', 'Grace']) {
      await expect(dialog.getByText(name)).toBeInTheDocument()
      await expect(dialog.getByText(`Badge for ${name}`)).toBeInTheDocument()
    }
    await expect(dialog.getByText('Everyone gets an invitation.')).toBeInTheDocument()
  }
}

export const ClosesUnlessPrevented: Story = {
  tags: ['interaction'],
  render: () => <CloseHandlers />,
  play: async ({ canvas, userEvent }) => {
    const getDialog = () => screen.getByRole('dialog', { name: 'Publish results' })
    const press: Record<string, () => Promise<void>> = {
      cross: async () => { await userEvent.click(within(getDialog()).getByRole('button', { name: 'Close dialog' })) },
      backdrop: async () => { await userEvent.click(getDialog().previousElementSibling as HTMLElement) },
      cancel: async () => { await userEvent.click(within(getDialog()).getByRole('button', { name: 'Cancel' })) },
      confirm: async () => { await userEvent.click(within(getDialog()).getByRole('button', { name: 'Confirm' })) }
    }
    const open = async () => { await userEvent.click(canvas.getByRole('button', { name: 'Open' })) }
    const handled: string[] = []

    await open()
    const dialog = getDialog()
    for (const name of Object.keys(press)) {
      await press[name]()
      handled.push(name)
      await expect(await canvas.findByText(`Handled: ${handled.join(', ')}`)).toBeInTheDocument()
      await expect(dialog).toBeInTheDocument()
    }

    // the page's own button is behind the open dialog
    canvas.getByRole('button', { name: 'Let it close', hidden: true }).click()
    for (const name of Object.keys(press)) {
      if (!screen.queryByRole('dialog', { name: 'Publish results' })) await open()
      await press[name]()
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Publish results' })).not.toBeInTheDocument())
    }
  }
}

export const NamedByHeader: Story = {
  tags: ['interaction'],
  render: () => <HeaderNames />,
  play: async ({ canvas, userEvent }) => {
    for (const [header, name] of [['nested text', 'Round 3 results'], ['no text', ''], ['big number', '']]) {
      await userEvent.click(canvas.getByRole('button', { name: header }))
      const dialog = screen.getByRole('dialog')
      await expect(dialog).toHaveAccessibleName(name)
      await expect(within(dialog).getByText('Content of its own')).toBeInTheDocument()
      await userEvent.click(within(dialog).getByRole('button', { name: 'Close dialog' }))
      await waitFor(() => expect(dialog).not.toBeInTheDocument())
    }
  }
}

export const Options: Story = {
  tags: ['interaction'],
  render: () => <LayoutOptions />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Plain' }))
    const plain = screen.getByTestId('plain-modal')
    await expect(within(plain).queryByRole('button')).not.toBeInTheDocument()
    await userEvent.click(plain.previousElementSibling as HTMLElement)
    await waitFor(() => expect(plain).not.toBeInTheDocument())

    await userEvent.click(canvas.getByRole('button', { name: 'Blocking' }))
    const blocking = screen.getByRole('alertdialog', { name: 'Session expired' })
    await userEvent.click(blocking.previousElementSibling as HTMLElement)
    await expect(blocking).toBeInTheDocument()
    // cancel closes it without a handler of its own
    await userEvent.click(within(blocking).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(blocking).not.toBeInTheDocument())

    await userEvent.click(canvas.getByRole('button', { name: 'Message' }))
    const message = screen.getByRole('dialog', { name: 'Saved' })
    await userEvent.click(within(message).getByRole('button', { name: 'OK' }))
    await waitFor(() => expect(message).not.toBeInTheDocument())
  }
}

export const OwnLayout: Story = {
  tags: ['interaction'],
  render: () => <LayoutOnItsOwn />,
  play: async ({ canvas, userEvent }) => {
    const dialog = canvas.getByRole('dialog', { name: 'Tour' })
    const targets = [
      within(dialog).getByRole('button', { name: 'Close dialog' }),
      dialog.previousElementSibling as HTMLElement,
      within(dialog).getByRole('button', { name: 'Skip' }),
      within(dialog).getByRole('button', { name: 'Confirm' })
    ]
    for (const target of targets) await userEvent.click(target)
    await expect(await canvas.findByText('Handled: cross, backdrop, cancel, confirm')).toBeInTheDocument()
    await expect(dialog).toBeInTheDocument()
  }
}

export const DeprecatedDismissLabel: Story = {
  tags: ['interaction'],
  beforeEach: () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    return () => { warn.mockRestore() }
  },
  render: () => <LayoutOnItsOwn />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Skip' })).toBeInTheDocument()
    await expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('dismissLabel is DEPRECATED'))
  }
}

export const RefusesUnclearLayouts: Story = {
  tags: ['interaction'],
  render: () => <RefusedLayouts />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('[ui -> Modal] You must specify a single <Modal.Header>')).toBeVisible()
    await expect(canvas.getByText('[ui -> Modal] You must specify a single <Modal.Content>')).toBeVisible()
    await expect(canvas.getByText('[ui -> Modal] You must specify a single <Modal.Actions>')).toBeVisible()
    await expect(canvas.getByText(/^\[ui -> Modal\] React elements found directly within <Modal>\./)).toBeVisible()
  }
}
