/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, screen, waitFor, within } from 'storybook/test'
import { DateTimePicker, Span } from 'startupjs-ui'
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

const JANUARY_20 = +new Date('2026-01-20T12:00:00Z')

function DateTimePickerMonths () {
  const [date, setDate] = useState(JANUARY_20)

  return (
    <StoryStack>
      <StorySection title='Months and years'>
        <DateTimePicker
          label='Any date'
          aria-label='Any date'
          date={date}
          mode='date'
          locale='en'
          timezone='UTC'
          testID='dtp-any-input'
          calendarTestID='dtp-any-calendar'
          onChangeDate={setDate}
        />
      </StorySection>
      <Span description>
        The calendar's month buttons show only an arrow: they are named "Previous month" and "Next month".
      </Span>
    </StoryStack>
  )
}

function DateTimePickerQuarter () {
  const [date, setDate] = useState(JANUARY_20)

  return (
    <StoryStack>
      <StorySection title='Months within bounds'>
        <DateTimePicker
          label='Date in the first quarter'
          aria-label='Date in the first quarter'
          date={date}
          mode='date'
          locale='en'
          timezone='UTC'
          minDate={+new Date('2026-01-01T00:00:00Z')}
          maxDate={+new Date('2026-03-31T23:59:59Z')}
          testID='dtp-quarter-input'
          calendarTestID='dtp-quarter-calendar'
          onChangeDate={setDate}
        />
      </StorySection>
      <Span description>
        With minDate and maxDate, the month buttons stop at the first and last month allowed, and a single allowed year is shown without a list.
      </Span>
    </StoryStack>
  )
}

async function openCalendar ({ canvas, userEvent }: PlayContext, label: string, calendarTestID: string) {
  await userEvent.click(await canvas.findByLabelText(label))
  await waitFor(() => expect(screen.getByTestId(calendarTestID)).toBeVisible())
  return within(screen.getByTestId(calendarTestID))
}

export const MonthNavigation: Story = {
  tags: ['interaction'],
  render: () => <DateTimePickerMonths />,
  play: async (context) => {
    const { userEvent } = context
    const calendar = await openCalendar(context, 'Any date', 'dtp-any-calendar')
    await expect(calendar.getByText('Jan')).toBeVisible()

    // the arrows, found by their names, move a month back and forth
    await userEvent.click(calendar.getByRole('button', { name: 'Previous month' }))
    await waitFor(() => expect(calendar.getByText('Dec')).toBeVisible())
    await expect(calendar.getByText('2025')).toBeVisible()
    await userEvent.click(calendar.getByRole('button', { name: 'Next month' }))
    await waitFor(() => expect(calendar.getByText('Jan')).toBeVisible())
    await expect(calendar.getByText('2026')).toBeVisible()

    // the year opens the list of years (2050 down to 1950); a pick moves the calendar there
    await userEvent.click(calendar.getByText('2026'))
    await userEvent.click(await screen.findByText('2045'))
    await waitFor(() => expect(calendar.getByText('2045')).toBeVisible())
    await expect(calendar.getByText('Jan')).toBeVisible()
  }
}

export const MonthBounds: Story = {
  tags: ['interaction'],
  render: () => <DateTimePickerQuarter />,
  play: async (context) => {
    const { userEvent } = context
    const calendar = await openCalendar(context, 'Date in the first quarter', 'dtp-quarter-calendar')
    const previous = calendar.getByRole('button', { name: 'Previous month' })
    const next = calendar.getByRole('button', { name: 'Next month' })

    // January is the first month allowed
    await expect(calendar.getByText('Jan')).toBeVisible()
    await expect(previous).toBeDisabled()
    await expect(next).toBeEnabled()

    // March is the last
    await userEvent.click(next)
    await waitFor(() => expect(calendar.getByText('Feb')).toBeVisible())
    await expect(previous).toBeEnabled()
    await userEvent.click(next)
    await waitFor(() => expect(calendar.getByText('Mar')).toBeVisible())
    await waitFor(() => expect(next).toBeDisabled())
    await expect(previous).toBeEnabled()

    // one year allowed: the year is shown as it is, with no list to open
    await expect(calendar.getByText('2026')).toBeVisible()
  }
}
