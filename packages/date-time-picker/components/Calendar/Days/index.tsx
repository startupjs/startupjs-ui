import { useMemo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { pug, observer } from 'startupjs'
import Span from '@startupjs-ui/span'
import Div from '@startupjs-ui/div'
import { useMoment } from '../../../helpers'
import { countMonths, getTabStop, isSameDay, moveDay, type CalendarDay } from '../dayKeys'
import './index.cssx.styl'

interface DaysProps {
  date: Date
  uiDate: number
  exactLocale: string
  timezone: string
  disabledDays: number[]
  maxDate?: number
  minDate?: number
  range?: [number, number]
  onChangeDate?: (value: number) => void
  onChangeMonth?: (months: number) => void
}

function Days ({
  date,
  uiDate,
  exactLocale,
  timezone,
  disabledDays,
  maxDate,
  minDate,
  range,
  onChangeDate,
  onChangeMonth
}: DaysProps): ReactNode {
  const moment = useMoment()
  const weekdaysShort = useMemo(() => {
    const data = (moment
      .tz(uiDate, timezone)
      .locale(exactLocale))
      ._locale
      ._weekdaysShort

    return data.map((day: string) => day.toUpperCase())
  }, [uiDate, timezone, exactLocale, moment])

  const matrixMonthDays = useMemo(() => {
    const data = []

    const nowDate = moment.tz(timezone)

    const currentDay = moment
      .tz(uiDate, timezone)
      .startOf('M')
      .startOf('w')
      .hours(nowDate.hours())
      .minutes(nowDate.minutes())
      .seconds(nowDate.seconds())
      .milliseconds(nowDate.milliseconds())

    for (let weekIndex = 0; weekIndex < 6; weekIndex++) {
      const weekLine = []
      for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        weekLine.push({
          label: currentDay.format('DD'),
          year: currentDay.year(),
          month: currentDay.month(),
          day: currentDay.date(),
          value: +currentDay,
          ariaLabel: currentDay.format('MMMM D, YYYY'),
          testID: `${currentDay.format('MM')}-` +
            `${currentDay.format('DD')}-${currentDay.format('YYYY')}`
        })
        currentDay.add(1, 'd')
      }
      data.push(weekLine)
    }

    return data
  }, [uiDate, timezone, moment])

  function _onChangeDay (item: any) {
    // the day comes last: the shown month may lack it
    const timestamp = +moment
      .tz(uiDate, timezone)
      .year(item.year)
      .month(item.month)
      .date(item.day)

    onChangeDate && onChangeDate(timestamp)
  }

  const isDisableDay = useCallback((value: number) => {
    const isDisabledDay = disabledDays.some(item => moment.tz(item, timezone).isSame(value, 'd'))
    const isBeforeMinDate = minDate != null
      ? moment.tz(minDate, timezone).isAfter(value, 'd')
      : false
    const isAfterMaxDate = maxDate != null
      ? moment.tz(maxDate, timezone).isBefore(value, 'd')
      : false

    return isDisabledDay || isBeforeMinDate || isAfterMaxDate
  }, [disabledDays, maxDate, minDate, timezone, moment])

  // web: the days are one Tab stop and the keys move between them (dayKeys.ts),
  // to another month's page too
  const [current, setCurrent] = useState<CalendarDay | null>(null)
  const tabStopRef = useRef<any>(null)
  const movedRef = useRef(false)
  const toDay = (value: any): CalendarDay => {
    const local = moment.tz(value, timezone)
    return { year: local.year(), month: local.month(), day: local.date() }
  }
  const shown = toDay(uiDate)
  const tabStop = getTabStop(matrixMonthDays.flat(), { current, picked: toDay(date), month: shown.month })

  // the day a key led to takes the focus once its month is the page shown
  useEffect(() => {
    if (!movedRef.current || !current || countMonths(toDay(uiDate), current)) return
    movedRef.current = false
    tabStopRef.current?.focus?.()
  }, [current, uiDate]) // eslint-disable-line react-hooks/exhaustive-deps

  function onDayKeyDown (event: any, item: any, column: number) {
    if (event.key === ' ') {
      event.preventDefault()
      if (!event.repeat && !isDisableDay(item.value)) _onChangeDay(item)
      return
    }
    const next = moveDay(item, event, {
      column,
      min: minDate == null ? undefined : toDay(minDate),
      max: maxDate == null ? undefined : toDay(maxDate)
    })
    if (!next) return
    event.preventDefault()
    if (isSameDay(next, item)) return
    movedRef.current = true
    setCurrent(next)
    const months = countMonths(shown, next)
    if (months) onChangeMonth?.(months)
  }

  function getLabelActive (value: number) {
    return range
      ? moment.tz(value, timezone).isSame(range[0], 'd') ||
      moment.tz(value, timezone).isSame(range[1], 'd')
      : moment.tz(value, timezone).isSame(date, 'd')
  }

  return pug`
    Div.row(key='week-header' row role='row')
      for shortDayName in weekdaysShort
        Div.cell(key=shortDayName role='columnheader')
          Span.shortName(key='shortName-' + shortDayName bold)= shortDayName

    for week, weekIndex in matrixMonthDays
      // noop to prevent eslint error about missing 'week'. TODO: implement eslint disable comments support in pug
      - (week => {})(week)
      Div.row(key='week-' + weekIndex row role='row')
        for day, dayIndex in matrixMonthDays[weekIndex]
          Div.cell(
            key=day.testID
            ref=day === tabStop ? tabStopRef : undefined
            tabIndex=day === tabStop ? 0 : -1
            role='gridcell'
            aria-label=day.ariaLabel
            styleName={
              isActive: !range && moment.tz(day.value, timezone).isSame(date, 'd'),
              isActiveRangeStart: range && moment.tz(day.value, timezone).isSame(range[0], 'd'),
              isActiveRange: range && moment.tz(day.value, timezone).isBetween(range[0], range[1], 'd'),
              isActiveRangeEnd: range && moment.tz(day.value, timezone).isSame(range[1], 'd')
            }
            disabled=isDisableDay(day.value)
            testID=day.testID
            onPress=() => _onChangeDay(day)
            onKeyDown=event => onDayKeyDown(event, day, dayIndex)
          )
            Span.label(
              key='day-label-' + weekIndex + '-' + dayIndex
              bold=getLabelActive(day.value)
              styleName={
                isMute: !moment.tz(day.value, timezone).isSame(uiDate, 'M'),
                isActive: getLabelActive(day.value)
              }
            )= day.label
  `
}

export default observer(Days)
