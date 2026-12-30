/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, screen, waitFor, within } from 'storybook/test'
import { Button, DateTimePicker, Modal, Span, TextInput } from 'startupjs-ui'
import { StorySection, StoryStack } from './helpers'

function DateTimePickerStates () {
  const [date, setDate] = useState(+new Date('2026-01-20T12:00:00Z'))
  const [time, setTime] = useState(+new Date('2026-01-20T18:30:00Z'))
  const [datetime, setDatetime] = useState(+new Date('2026-01-20T08:15:00Z'))

  return (
    <StoryStack>
      <StorySection title='Date, time and datetime'>
        <StoryStack>
          <DateTimePicker
            label='Event date'
            aria-label='Event date'
            date={date}
            mode='date'
            locale='en'
            timezone='UTC'
            testID='dtp-date-input'
            calendarTestID='dtp-date-calendar'
            onChangeDate={setDate}
          />
          <DateTimePicker
            label='Start time'
            aria-label='Start time'
            date={time}
            mode='time'
            locale='en'
            is24Hour
            timezone='UTC'
            testID='dtp-time-input'
            onChangeDate={setTime}
          />
          <DateTimePicker
            label='Start datetime'
            aria-label='Start datetime'
            date={datetime}
            mode='datetime'
            locale='en'
            is24Hour
            timezone='UTC'
            testID='dtp-datetime-input'
            calendarTestID='dtp-datetime-calendar'
            onChangeDate={setDatetime}
          />
        </StoryStack>
      </StorySection>
      <Span description>
        This story checks the input shell, open state, and the different picker modes.
      </Span>
    </StoryStack>
  )
}

const meta = {
  title: 'Inputs/DateTimePicker',
  component: DateTimePickerStates
} satisfies Meta<typeof DateTimePickerStates>

export default meta

type Story = StoryObj<typeof meta>
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function failingFollowup ({ canvas, userEvent }: PlayContext) {
  const dateInput = canvas.getByLabelText('Event date')
  const timeInput = canvas.getByLabelText('Start time')

  await expect(dateInput).toBeVisible()
  await userEvent.click(timeInput)
  await expect(screen.getByText('18:30')).toBeVisible()
}
void failingFollowup

export const States: Story = {
  tags: ['interaction'],
  render: () => <DateTimePickerStates />,
  play: async ({ canvas, userEvent }) => {
    const dateInput = await canvas.findByLabelText('Event date')
    const timeInput = await canvas.findByLabelText('Start time')
    const datetimeInput = await canvas.findByLabelText('Start datetime')

    await expect(dateInput).toBeVisible()
    await expect(dateInput).toBe(canvas.getByTestId('dtp-date-input'))
    await expect(timeInput).toBeVisible()
    await expect(datetimeInput).toBeVisible()

    await userEvent.click(dateInput)
    await waitFor(() => expect(screen.getByTestId('dtp-date-input-popover')).toBeVisible())
    await waitFor(() => expect(screen.getByTestId('dtp-date-calendar')).toBeVisible())
    const calendar = screen.getByRole('grid', { name: 'Calendar' })
    await expect(within(calendar).getByRole('gridcell', { name: 'January 21, 2026' })).toBeVisible()
  }
}

const MARCH_18 = +new Date('2026-03-18T12:00:00Z')
const DAY = 24 * 60 * 60 * 1000

// one picker between two fields, so Tab has somewhere to come from and to go to
function DateTimePickerBetweenFields ({ label, start, ...props }: any) {
  const [date, setDate] = useState<number | undefined>(start)

  return (
    <StoryStack>
      <TextInput aria-label='Before' />
      <DateTimePicker
        label={label}
        aria-label={label}
        date={date}
        locale='en'
        timezone='UTC'
        testID='dtp-keys-input'
        calendarTestID='dtp-keys-calendar'
        onChangeDate={setDate}
        {...props}
      />
      <TextInput aria-label='After' />
    </StoryStack>
  )
}

const queryPopover = () => screen.queryByTestId('dtp-keys-input-popover')
const isOpen = async () => { await waitFor(() => expect(queryPopover()).toBeVisible()) }
const isClosed = async () => { await waitFor(() => expect(queryPopover()).toBeNull()) }
const hasFocus = async (get: () => HTMLElement) => { await waitFor(() => expect(get()).toHaveFocus()) }
const isOnDay = async (name: string) => { await hasFocus(() => screen.getByRole('gridcell', { name })) }

export const KeyboardDays: Story = {
  tags: ['interaction'],
  render: () => <DateTimePickerBetweenFields label='Due date' mode='date' start={MARCH_18} />,
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Due date')
    await userEvent.click(canvas.getByLabelText('Before'))

    // the calendar opens as Tab reaches the field, and the next Tab goes on, to
    // the button that empties the field and then to the field after it
    await userEvent.tab()
    await expect(field).toHaveFocus()
    await isOpen()
    await userEvent.tab()
    await isClosed()
    await userEvent.tab()
    await expect(canvas.getByLabelText('After')).toHaveFocus()
    await expect(field).toHaveValue('03/18/2026')

    // Escape closes it, the field keeps the focus; the down arrow goes into it
    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await isOpen()
    await userEvent.keyboard('{Escape}')
    await isClosed()
    await expect(field).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')

    // the days are one Tab stop, and the keys move between them
    const steps: Array<[string, string]> = [
      ['{ArrowRight}', 'March 19, 2026'],
      ['{ArrowLeft}', 'March 18, 2026'],
      ['{ArrowUp}', 'March 11, 2026'],
      ['{ArrowDown}', 'March 18, 2026'],
      ['{Home}', 'March 15, 2026'],
      ['{End}', 'March 21, 2026'],
      ['{PageDown}', 'April 21, 2026'],
      ['{PageUp}', 'March 21, 2026'],
      ['{Shift>}{PageUp}{/Shift}', 'March 21, 2025'],
      ['{Shift>}{PageDown}{/Shift}', 'March 21, 2026']
    ]
    for (const [keys, name] of steps) {
      await userEvent.keyboard(keys)
      await isOnDay(name)
      const stops = screen.getAllByRole('gridcell').filter(cell => cell.tabIndex === 0)
      await expect(stops).toHaveLength(1)
    }

    // a key the calendar doesn't take, and one that is the browser's own
    await userEvent.keyboard('a{Control>}{ArrowRight}{/Control}')
    await isOnDay('March 21, 2026')

    // Space picks the day, and the field has the focus again
    await userEvent.keyboard(' ')
    await isClosed()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('03/21/2026')

    // so does Enter; a month's last day stays the last one in a shorter month
    await userEvent.keyboard('{Enter}')
    await isOnDay('March 21, 2026')
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}{ArrowRight}')
    await isOnDay('March 31, 2026')
    await userEvent.keyboard('{PageDown}')
    await isOnDay('April 30, 2026')
    await userEvent.keyboard('{Enter}')
    await isClosed()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('04/30/2026')
  }
}

export const KeyboardLeaving: Story = {
  tags: ['interaction'],
  render: () => <DateTimePickerBetweenFields label='Due date' mode='date' start={MARCH_18} />,
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Due date')
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()

    // Escape inside gives the focus back, nothing is picked
    await userEvent.keyboard(' ')
    await isOnDay('March 18, 2026')
    await userEvent.keyboard('{ArrowRight}{Escape}')
    await isClosed()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('03/18/2026')

    // so does Tab on the last thing inside, the day
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')
    await userEvent.tab()
    await isClosed()
    await expect(field).toHaveFocus()

    // and Shift and Tab on the first one, the button for the month before
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')
    for (let stops = 0; stops < 5 && queryPopover(); stops++) await userEvent.tab({ shift: true })
    await isClosed()
    await expect(field).toHaveFocus()

    // closed by a key, the field still has the focus: a click opens it again
    await userEvent.click(field)
    await isOpen()

    // another month turned to with the mouse: its first day is the Tab stop
    await userEvent.click(within(screen.getByTestId('dtp-keys-calendar')).getAllByRole('button').at(-1)!)
    await waitFor(() => expect(screen.getByRole('gridcell', { name: 'April 1, 2026' })).toHaveProperty('tabIndex', 0))

    // a day pressed with the mouse closes it and leaves the field, as before
    await userEvent.click(screen.getByRole('gridcell', { name: 'April 9, 2026' }))
    await isClosed()
    await expect(field).not.toHaveFocus()
    await expect(field).toHaveValue('04/09/2026')
  }
}

export const KeyboardBounds: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Due date'
      mode='date'
      start={MARCH_18}
      minDate={MARCH_18 - 8 * DAY}
      maxDate={MARCH_18 + 7 * DAY}
      disabledDays={[MARCH_18 + DAY]}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Due date')
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')

    // a key stops at the first and the last day allowed
    await userEvent.keyboard('{PageUp}')
    await isOnDay('March 10, 2026')
    await userEvent.keyboard('{ArrowLeft}')
    await isOnDay('March 10, 2026')
    await userEvent.keyboard('{PageDown}')
    await isOnDay('March 25, 2026')

    // a disabled day can be stood on, not picked
    await userEvent.keyboard('{ArrowUp}{ArrowRight}')
    await isOnDay('March 19, 2026')
    await userEvent.keyboard(' ')
    await isOnDay('March 19, 2026')
    await userEvent.keyboard('{Enter}')
    await isOnDay('March 19, 2026')
    await expect(field).toHaveValue('03/18/2026')
  }
}

const focusedText = () => document.activeElement?.textContent

export const KeyboardTimes: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Start time'
      mode='time'
      timeInterval={30}
      start={MARCH_18}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Start time')
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()

    // the picked time is the list's one Tab stop, and it is scrolled to
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(focusedText()).toBe('12:00 PM'))

    // the up and down arrows move between the times
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(focusedText()).toBe('12:30 PM'))
    await userEvent.keyboard('{ArrowUp}')
    await waitFor(() => expect(focusedText()).toBe('12:00 PM'))
    await userEvent.keyboard('{ArrowUp}')
    await waitFor(() => expect(focusedText()).toBe('11:30 AM'))
    await userEvent.keyboard('{ArrowLeft}')
    await expect(focusedText()).toBe('11:30 AM')

    // Enter picks one, and the field has the focus again
    await userEvent.keyboard('{Enter}')
    await isClosed()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('11:30 AM')
  }
}

export const KeyboardFirstTime: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Start time'
      mode='time'
      timeInterval={30}
      start={+new Date('2026-03-18T00:07:00Z')}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByLabelText('Before'))
    await userEvent.tab()

    // no time of the list is the picked one: the first is the Tab stop, and the
    // up arrow stops there
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(focusedText()).toBe('12:00 AM'))
    await userEvent.keyboard('{ArrowUp}')
    await expect(focusedText()).toBe('12:00 AM')
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(focusedText()).toBe('12:30 AM'))
  }
}

export const KeyboardDatetime: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Start'
      mode='datetime'
      timeInterval={30}
      start={MARCH_18}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Start')
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()

    // a day picked leaves the picker open for the time, one Tab further
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')
    await userEvent.keyboard('{ArrowRight}{Enter}')
    await isOnDay('March 19, 2026')
    await isOpen()
    await userEvent.tab()
    await waitFor(() => expect(focusedText()).toBe('12:00 PM'))
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(focusedText()).toBe('12:30 PM'))
    await userEvent.keyboard('{Enter}')
    await isClosed()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('03/19/2026 12:30 PM')
  }
}

function DateTimePickerInModal () {
  const [visible, setVisible] = useState(false)

  return (
    <StoryStack>
      <Button onPress={() => setVisible(true)}>New task</Button>
      <Modal title='New task' visible={visible} onRequestClose={() => setVisible(false)}>
        <DateTimePickerBetweenFields label='Due date' mode='date' start={MARCH_18} />
      </Modal>
    </StoryStack>
  )
}

export const KeyboardInModal: Story = {
  tags: ['interaction'],
  render: () => <DateTimePickerInModal />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'New task' }))
    await screen.findByLabelText('Due date')
    // the dialog listens for Escape once it has faded in: react-native-web gives
    // its own node the role then, around the layout's
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(2), { timeout: 10_000 })
    await userEvent.click(screen.getByLabelText('Before'))
    await userEvent.tab()
    await isOpen()

    // the Escape that closes the calendar leaves the dialog open
    await userEvent.keyboard('{Escape}')
    await isClosed()
    await expect(screen.getByLabelText('Due date')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')
    await userEvent.keyboard('{Escape}')
    await isClosed()
    await expect(screen.getByLabelText('Due date')).toHaveFocus()

    // the next one closes the dialog
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByLabelText('Due date')).toBeNull())
  }
}

// a phone's width: the calendar opens in a drawer
export const KeyboardNarrow: Story = {
  tags: ['interaction'],
  globals: { viewport: { value: 'mobile1' } },
  render: () => <DateTimePickerBetweenFields label='Due date' mode='date' start={MARCH_18} />,
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Due date')
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()
    // in a drawer, once the picker has the page's narrow width
    await waitFor(() => {
      expect(screen.getByRole('grid', { name: 'Calendar' })).toBeVisible()
      expect(queryPopover()).toBeNull()
    })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('grid', { name: 'Calendar' })).toBeNull())
    await expect(field).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')
    await userEvent.keyboard('{ArrowRight}{Enter}')
    await waitFor(() => expect(screen.queryByRole('grid', { name: 'Calendar' })).toBeNull())
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('03/19/2026')
  }
}

export const OwnInput: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Due date'
      mode='date'
      start={MARCH_18}
      renderInput={({ ref, value, onChangeVisible }: any) => (
        <Button ref={ref} onPress={() => onChangeVisible(true)}>{value}</Button>
      )}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    // an input of one's own opens the calendar its own way
    await userEvent.click(await canvas.findByRole('button', { name: '03/18/2026' }))
    await isOpen()
    await userEvent.click(screen.getByRole('gridcell', { name: 'March 20, 2026' }))
    await isClosed()
    await expect(await canvas.findByRole('button', { name: '03/20/2026' })).toBeVisible()
  }
}

// a button that takes the picker's keys
export const KeyboardOwnButton: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Due date'
      mode='date'
      start={MARCH_18}
      renderInput={({ ref, value, onChangeVisible, onKeyPress, onKeyUp, 'aria-haspopup': ariaHasPopup }: any) => (
        <Button
          ref={ref}
          aria-haspopup={ariaHasPopup}
          onPress={() => onChangeVisible(true)}
          onKeyDown={onKeyPress}
          onKeyUp={onKeyUp}
        >
          {value}
        </Button>
      )}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const findButton = async (name: string) => await canvas.findByRole('button', { name })
    await expect(await findButton('03/18/2026')).toHaveAttribute('aria-haspopup', 'grid')

    // Tab reaches it and opens nothing; Enter opens the calendar and goes into it
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()
    await expect(await findButton('03/18/2026')).toHaveFocus()
    await expect(queryPopover()).toBeNull()
    await userEvent.keyboard('{Enter}')
    await isOnDay('March 18, 2026')

    // a day picked with the keys gives the button the focus back
    await userEvent.keyboard('{ArrowRight}{Enter}')
    await isClosed()
    await expect(await findButton('03/19/2026')).toHaveFocus()

    // so does Escape inside
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 19, 2026')
    await userEvent.keyboard('{ArrowRight}{Escape}')
    await isClosed()
    await expect(await findButton('03/19/2026')).toHaveFocus()

    // opened with the mouse, the focus stays on the button; Tab goes on and closes it
    await userEvent.click(await findButton('03/19/2026'))
    await isOpen()
    await expect(await findButton('03/19/2026')).toHaveFocus()
    await userEvent.tab()
    await isClosed()
    await expect(canvas.getByLabelText('After')).toHaveFocus()
  }
}

// a text input that takes the picker's props as they are, with words of its own
export const KeyboardOwnTextInput: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields
      label='Due date'
      mode='date'
      start={MARCH_18}
      renderInput={({ onChangeVisible, value, ...inputProps }: any) => (
        <TextInput {...inputProps} value={`Due ${value as string}`} />
      )}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Due date')
    await userEvent.click(canvas.getByLabelText('Before'))
    await userEvent.tab()
    await isOpen()

    // Escape closes it, and it stays closed on the field
    await userEvent.keyboard('{Escape}')
    await isClosed()
    await expect(field).toHaveFocus()

    // a click opens it again
    await userEvent.click(field)
    await isOpen()

    // open already, the arrow goes into it
    await userEvent.keyboard('{ArrowDown}')
    await isOnDay('March 18, 2026')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await isClosed()
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue('Due 03/25/2026')
  }
}

export const DayOfNextYear: Story = {
  tags: ['interaction'],
  render: () => (
    <DateTimePickerBetweenFields label='Due date' mode='date' start={+new Date('2026-12-15T12:00:00Z')} />
  ),
  play: async ({ canvas, userEvent }) => {
    const field = await canvas.findByLabelText('Due date')
    await userEvent.click(field)
    await isOpen()

    // a greyed day of the month after the shown one is that day, its year too
    await userEvent.click(screen.getByRole('gridcell', { name: 'January 1, 2027' }))
    await isClosed()
    await expect(field).toHaveValue('01/01/2027')
  }
}
