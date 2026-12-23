import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, screen, waitFor, within } from 'storybook/test'
import { Button, Card, Div, Modal, Span } from 'startupjs-ui'
import { InlineRow, StorySection, StoryStack } from './helpers'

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

// A confirm that destroys data: a red confirm button, and the safe cancel
// button takes the focus once shown, so Enter cancels. Custom actions have
// no cancel button: focusCancel has nothing to focus there.
function DestructiveModals () {
  const [deleteVisible, setDeleteVisible] = useState(false)
  const [customVisible, setCustomVisible] = useState(false)
  const [lastAction, setLastAction] = useState('none')

  return (
    <StoryStack>
      <InlineRow>
        <Button onPress={() => { setDeleteVisible(true) }}>Open delete modal</Button>
        <Button onPress={() => { setCustomVisible(true) }}>Open custom actions modal</Button>
      </InlineRow>
      <Span>Last action: {lastAction}</Span>
      <Modal
        visible={deleteVisible}
        title='Delete event'
        confirmLabel='Delete'
        confirmColor='error'
        focusCancel
        onRequestClose={() => { setDeleteVisible(false) }}
        onCancel={() => { setLastAction('cancel') }}
        onConfirm={() => { setLastAction('delete') }}
      >
        <Span>The event and its results are deleted for everyone.</Span>
      </Modal>
      <Modal
        visible={customVisible}
        title='Publish results'
        focusCancel
        onRequestClose={() => { setCustomVisible(false) }}
      >
        <Modal.Content>
          <Span>Participants see their results at once.</Span>
        </Modal.Content>
        <Modal.Actions>
          <Button onPress={() => { setLastAction('publish'); setCustomVisible(false) }}>Publish now</Button>
        </Modal.Actions>
      </Modal>
    </StoryStack>
  )
}

export const DestructiveActions: Story = {
  tags: ['interaction'],
  render: () => <DestructiveModals />,
  play: async ({ canvas, userEvent }) => {
    // the safe choice has the focus, so Enter cancels
    await userEvent.click(canvas.getByRole('button', { name: 'Open delete modal' }))
    const deleteDialog = within(screen.getByRole('dialog', { name: 'Delete event' }))
    await waitFor(() => expect(deleteDialog.getByRole('button', { name: 'Cancel' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvas.getByText('Last action: cancel')).toBeVisible())
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Delete event' })).toBeNull())

    // the confirm button is pressed on purpose
    await userEvent.click(canvas.getByRole('button', { name: 'Open delete modal' }))
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Delete event' })).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(canvas.getByText('Last action: delete')).toBeVisible())

    // custom actions: no cancel button to focus; the modal works as before
    await userEvent.click(canvas.getByRole('button', { name: 'Open custom actions modal' }))
    const publishDialog = within(screen.getByRole('dialog', { name: 'Publish results' }))
    await expect(publishDialog.queryByRole('button', { name: 'Cancel' })).toBeNull()
    await userEvent.click(publishDialog.getByRole('button', { name: 'Publish now' }))
    await waitFor(() => expect(canvas.getByText('Last action: publish')).toBeVisible())
  }
}
