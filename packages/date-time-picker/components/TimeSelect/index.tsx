import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useCallback,
  useImperativeHandle,
  useState,
  type ReactNode,
  type RefObject
} from 'react'
import { pug, observer } from 'startupjs'
import Div from '@startupjs-ui/div'
import FlatList from '@startupjs-ui/flat-list'
import Span from '@startupjs-ui/span'
import { useMoment } from '../../helpers'
import STYLES from './index.cssx.styl'

export interface TimeSelectRef {
  scrollToIndex: (date?: Date) => void
}

interface TimeSelectProps {
  date: Date
  exactLocale: string
  timezone: string
  is24Hour?: boolean
  minDate?: number
  maxDate?: number
  timeInterval: number
  onChangeDate?: (value: number) => void
  /** Called once the time that is the list's Tab stop is drawn */
  onTabStop: () => void
  ref?: RefObject<TimeSelectRef>
}

// One time of the list; `onTabStop` is given to the one that is the
// Tab stop and called with its node once it is drawn. The ref is an object: Div
// sets a pressable block's role, and its disabled state, through `ref.current`
function TimeCell ({ onTabStop, children, ...props }: any): ReactNode {
  const cellRef = useRef<any>(null)
  useLayoutEffect(() => { onTabStop?.(cellRef.current) }, [onTabStop])

  return pug`
    Div(
      ...props
      ref=cellRef
      tabIndex=onTabStop ? 0 : -1
    )= children
  `
}

// TODO: add displayTimeVariant
function TimeSelect ({
  date,
  exactLocale,
  timezone,
  is24Hour,
  minDate,
  maxDate,
  timeInterval,
  onChangeDate,
  onTabStop,
  ref
}: TimeSelectProps): ReactNode {
  const moment = useMoment()
  const refScroll = useRef<any>(null)

  // we are looking for 'a' in current locale
  // to figure out whether to apply 12 hour format
  const _is24Hour = useMemo(() => {
    if (is24Hour != null) return is24Hour
    const lt = (moment().locale(exactLocale))._locale._longDateFormat.LT
    return !/a/i.test(lt)
  }, [is24Hour, exactLocale, moment])

  const preparedData = useMemo(() => {
    const res: { label: string, value: number, disabled: boolean }[] = []

    let currentTimestamp = +moment.tz(date, timezone).locale(exactLocale).startOf('d')
    const endTimestamp = +moment.tz(date, timezone).locale(exactLocale).endOf('d')
    const intervalTimestamp = timeInterval * 60 * 1000

    const format = _is24Hour
      ? (moment.tz(date, timezone).locale(exactLocale))._locale._longDateFormat.LT
      : 'hh:mm A'

    while (currentTimestamp < endTimestamp) {
      res.push({
        label: moment.tz(currentTimestamp, timezone).locale(exactLocale).format(format),
        value: currentTimestamp,
        disabled: (maxDate != null && currentTimestamp > maxDate) ||
          (minDate != null && currentTimestamp < minDate)
      })
      currentTimestamp += intervalTimestamp
    }

    return res
  }, [date, exactLocale, timezone, timeInterval, _is24Hour, maxDate, minDate, moment])

  const scrollToIndex = useCallback((_date: Date = date) => {
    const dateTimestamp = +moment.tz(_date, timezone)
    const index = preparedData.findIndex(item => dateTimestamp === item.value)
    if (index === -1) return
    refScroll.current?.scrollToIndex?.({ index, animated: false })
  }, [date, timezone, preparedData, moment])

  useImperativeHandle(ref, () => ({ scrollToIndex }), [scrollToIndex])
  useEffect(() => {
    scrollToIndex()
  }, [scrollToIndex])

  // web: the times are one Tab stop (the picked one, else the first)
  // and the up and down arrows move between them
  const [current, setCurrent] = useState<number | null>(null)
  const movedRef = useRef(false)
  const picked = preparedData.findIndex(item => +moment(date) === item.value)
  const tabStop = current ?? Math.max(picked, 0)

  function onTimeKeyDown (event: any, index: number) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    const step = event.key === 'ArrowUp' ? -1 : 1
    event.preventDefault()
    if (!preparedData[index + step]) return
    movedRef.current = true
    setCurrent(index + step)
  }

  // the time an arrow led to takes the focus as it becomes the Tab stop. The list
  // draws a late time only once it is scrolled there: the picker is told then
  const onTabStopDrawn = useCallback((node: any) => {
    if (!movedRef.current) return onTabStop()
    movedRef.current = false
    node?.focus?.()
  }, [onTabStop])

  function renderItem ({ item, index }: { item: any, index: number }): ReactNode {
    const isActive = +moment(date) === item.value

    return pug`
      TimeCell.cell(
        styleName={ isActive }
        disabled=item.disabled
        onTabStop=index === tabStop ? onTabStopDrawn : undefined
        onPress=() => onChangeDate && onChangeDate(item.value)
        onKeyDown=event => onTimeKeyDown(event, index)
      )
        Span.label(styleName={ isActive })
          = item.label
    `
  }

  const length = STYLES.cell.height

  return pug`
    FlatList(
      ref=refScroll
      data=preparedData
      renderItem=renderItem
      getItemLayout=(data, index) => ({
        offset: length * index,
        length,
        index
      })
      keyExtractor=item => String(item.value)
    )
  `
}

export default observer(TimeSelect)
