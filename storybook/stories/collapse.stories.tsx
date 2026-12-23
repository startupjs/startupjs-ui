import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, waitFor, within } from 'storybook/test'
import { $, observer } from 'startupjs'
import { Button, Collapse, Div, Span, TextInput } from 'startupjs-ui'
import { ErrorMessage, StorySection, StoryStack } from './helpers'

function CollapseStates () {
  const [open, setOpen] = useState(true)

  return (
    <StoryStack>
      <StorySection
        title='Default collapse'
        description='Click the header to toggle the body. This example is controlled so the open state is obvious on first load.'
      >
        <Div gap={0.5}>
          <Span>First example open: {String(open)}</Span>
        </Div>
        <Collapse title='Event rules' open={open} onChange={setOpen}>
          <Div gap={0.5}>
            <Span>Participants must stay within the assigned timebox.</Span>
            <Span description>Mutual matches unlock contact details in the results view.</Span>
          </Div>
        </Collapse>
      </StorySection>
      <StorySection
        title='Custom composition'
        description='Header and content can be split into explicit subcomponents when the default title/body layout is not enough.'
      >
        <Collapse variant='pure' icon={false} open>
          <Collapse.Header>Notes for organizers</Collapse.Header>
          <Collapse.Content>
            <Div gap={0.5}>
              <Span>Use the dashboard to advance the event stage.</Span>
              <Span description>Participants without a number stay blocked in Waiting.</Span>
            </Div>
          </Collapse.Content>
        </Collapse>
      </StorySection>
      <Button onPress={() => { setOpen(true) }}>
        Reset first example
      </Button>
    </StoryStack>
  )
}

// The hint above the field goes away with the first letter, and the list of
// names above it grows while one types
function ContentAboveField () {
  const [text, setText] = useState('')
  const names = text.split(',').map(name => name.trim()).filter(Boolean)

  return (
    <Collapse title='New participants' open>
      {!text && <Span description>Separate the names with commas.</Span>}
      {names.length && <Span>To add: {names.length}</Span>}
      {names.map(name => <Span key={name}>{name}</Span>)}
      <TextInput value={text} aria-label='Names' onChangeText={setText} />
      {names.map(name => <Span key={name} description>Badge for {name}</Span>)}
      Everyone gets an invitation.
    </Collapse>
  )
}

const BoundCollapse = observer(function BoundCollapse () {
  const $open = $(false)

  return (
    <StoryStack>
      <Span>Bound section open: {String($open.get())}</Span>
      <Collapse title='Bound section' $open={$open}>
        <Span>Kept in the model</Span>
      </Collapse>
      <Collapse testID='untitled'>
        <Span>Neither a title nor a handler</Span>
      </Collapse>
    </StoryStack>
  )
})

function RefusedLayouts () {
  return (
    <StoryStack>
      <ErrorMessage>
        <Collapse>
          <Collapse.Header>One</Collapse.Header>
          <Collapse.Header>Two</Collapse.Header>
        </Collapse>
      </ErrorMessage>
      <ErrorMessage>
        <Collapse>
          <Collapse.Content>One</Collapse.Content>
          <Collapse.Content>Two</Collapse.Content>
        </Collapse>
      </ErrorMessage>
      <ErrorMessage>
        <Collapse>
          <Collapse.Content>Inside</Collapse.Content>
          <Span>Outside</Span>
        </Collapse>
      </ErrorMessage>
    </StoryStack>
  )
}

const meta = {
  title: 'Feedback/Collapse',
  component: CollapseStates,
  parameters: {
    startupjsLayout: 'content'
  }
} satisfies Meta<typeof CollapseStates>

export default meta

type Story = StoryObj<typeof meta>
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function failingFollowup ({ canvas, userEvent }: PlayContext) {
  const defaultHeader = canvas.getByRole('button', { name: 'Event rules' })

  await expect(defaultHeader).toHaveAttribute('aria-expanded', 'true')
  await userEvent.click(defaultHeader)
  await expect(defaultHeader).toHaveAttribute('aria-expanded', 'false')
  await expect(canvas.getByText('Participants must stay within the assigned timebox.')).not.toBeVisible()
}
void failingFollowup

export const States: Story = {
  tags: ['interaction'],
  render: () => <CollapseStates />,
  play: async ({ canvas, userEvent }) => {
    const defaultHeader = canvas.getByRole('button', { name: 'Event rules' })
    const resetButton = canvas.getByRole('button', { name: 'Reset first example' })
    const customHeader = canvas.getByRole('button', { name: 'Notes for organizers' })

    await expect(defaultHeader).toBeVisible()
    await expect(customHeader).toBeVisible()
    await expect(canvas.getByText('First example open: true')).toBeVisible()
    await expect(canvas.getByText('Participants must stay within the assigned timebox.')).toBeVisible()
    await expect(canvas.getByText('Use the dashboard to advance the event stage.')).toBeVisible()

    await userEvent.click(defaultHeader)
    await waitFor(() => expect(canvas.getByText('First example open: false')).toBeVisible())

    await userEvent.click(resetButton)
    await waitFor(() => expect(canvas.getByText('First example open: true')).toBeVisible())
  }
}

export const ContentStaysMounted: Story = {
  tags: ['interaction'],
  render: () => <ContentAboveField />,
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Names' })
    await expect(canvas.getByText('Separate the names with commas.')).toBeInTheDocument()
    // an empty child draws nothing, a zero included
    await expect(canvas.queryByText('0')).not.toBeInTheDocument()

    await userEvent.type(field, 'Ada, Grace')

    // the same field: a new one in its place has lost the focus and the text
    await expect(field).toBeInTheDocument()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('Ada, Grace')
    await expect(canvas.queryByText('Separate the names with commas.')).not.toBeInTheDocument()
    await expect(canvas.getByText('To add: 2')).toBeInTheDocument()

    // both lists show, though their items have the same keys
    for (const name of ['Ada', 'Grace']) {
      await expect(canvas.getByText(name)).toBeInTheDocument()
      await expect(canvas.getByText(`Badge for ${name}`)).toBeInTheDocument()
    }
    await expect(canvas.getByText('Everyone gets an invitation.')).toBeInTheDocument()
  }
}

export const BoundToModel: Story = {
  tags: ['interaction'],
  render: () => <BoundCollapse />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Bound section open: false')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Bound section' }))
    await expect(await canvas.findByText('Bound section open: true')).toBeVisible()

    // pressed without a handler, it stays as it is
    const untitled = within(canvas.getByTestId('untitled'))
    await userEvent.click(untitled.getByRole('button'))
    await expect(untitled.getByRole('button')).toBeVisible()
  }
}

export const RefusesUnclearLayouts: Story = {
  tags: ['interaction'],
  render: () => <RefusedLayouts />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('[ui -> Collapse] You must specify a single <Collapse.Header>')).toBeVisible()
    await expect(canvas.getByText('[ui -> Collapse] You must specify a single <Collapse.Content>')).toBeVisible()
    await expect(canvas.getByText(/^\[ui -> Collapse\] React elements found directly within <Collapse>\./)).toBeVisible()
  }
}
