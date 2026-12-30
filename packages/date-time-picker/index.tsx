import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useEffect,
  useImperativeHandle,
  type ReactNode,
  type RefObject
} from 'react'
import { Platform, type StyleProp, type ViewStyle } from 'react-native'
import RNDateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { pug, observer, useBind, $ } from 'startupjs'
import { themed, useMedia } from '@startupjs-ui/core'
import Button from '@startupjs-ui/button'
import Div from '@startupjs-ui/div'
import Divider from '@startupjs-ui/divider'
import TextInput, { type UITextInputProps } from '@startupjs-ui/text-input'
import AbstractPopover from '@startupjs-ui/abstract-popover'
import Drawer from '@startupjs-ui/drawer'
import { faTimesCircle } from '@fortawesome/free-solid-svg-icons'
import { getLocale, useMoment } from './helpers'
import { Calendar, TimeSelect } from './components'
import './index.cssx.styl'

export default observer(themed('DateTimePicker', DateTimePicker))

export const _PropsJsonSchema = {/* DateTimePickerProps */}

export interface DateTimePickerProps extends Omit<UITextInputProps, 'value' | 'onChangeText' | 'ref'> {
  /** Ref to access underlying input */
  ref?: RefObject<any>
  /** Custom styles applied to the root input */
  style?: StyleProp<ViewStyle>
  /** Custom styles for content container */
  contentStyle?: Record<string, any>
  /** Date formatting string from moment */
  dateFormat?: string
  /** Picker display mode @default 'spinner' */
  display?: 'default' | 'spinner' | 'calendar' | 'clock'
  /** Minutes step for time selection @default 5 */
  timeInterval?: number
  /** Force 24 hour time format (auto-detected when not provided) */
  is24Hour?: boolean
  /** Input size preset @default 'm' */
  size?: 'l' | 'm' | 's'
  /** Picker type @default 'datetime' */
  mode?: 'date' | 'time' | 'datetime' | 'countdown'
  /** Custom renderer for input component */
  renderInput?: (inputProps: Record<string, any> & { onChangeVisible: (value: boolean) => void }) => ReactNode
  /** Locale identifier (falls back to device locale) */
  locale?: string
  /** Selected date range (start/end timestamps) */
  range?: [number, number]
  /** IANA timezone name @default moment.tz.guess() */
  timezone?: string
  /** Array of disabled day timestamps */
  disabledDays?: number[]
  /** Current value as timestamp */
  date?: number
  /** Disable interactions @default false */
  disabled?: boolean
  /** Render as readonly @default false */
  readonly?: boolean
  /** Placeholder text */
  placeholder?: string
  /** Maximum available date as timestamp */
  maxDate?: number
  /** Minimum available date as timestamp */
  minDate?: number
  /** Controlled visibility */
  visible?: boolean
  /** Scoped model controlling visibility */
  $visible?: any
  /** Test identifier for the input; on tablet/web the anchored popover also gets `{testID}-popover` when set */
  testID?: string
  /** Test identifier for calendar root; if `testID` is unset, the popover uses `{calendarTestID}-popover` when set */
  calendarTestID?: string
  /** Called when user presses input (native) */
  onPressIn?: (...args: any[]) => void
  /** Called with selected timestamp (or undefined when cleared) */
  onChangeDate?: (value?: number) => void
  /** Called before opening (controlled visibility mode) */
  onRequestOpen?: () => void
  /** Called before closing (controlled visibility mode) */
  onRequestClose?: () => void
  /** Error state flag @private */
  _hasError?: boolean
}

function DateTimePicker ({
  style,
  contentStyle = {},
  dateFormat,
  display = 'spinner',
  timeInterval = 5,
  is24Hour,
  size = 'm',
  mode = 'datetime',
  renderInput,
  locale,
  range,
  timezone,
  disabledDays = [],
  date,
  disabled,
  readonly,
  placeholder,
  maxDate,
  minDate,
  visible,
  $visible,
  testID,
  calendarTestID,
  onPressIn,
  onChangeDate,
  onRequestOpen,
  onRequestClose,
  _hasError,
  ref,
  ...props
}: DateTimePickerProps): ReactNode {
  const moment = useMoment()
  timezone ??= moment.tz.guess()
  const media: any = useMedia()
  const [textInput, setTextInput] = useState('')
  const refTimeSelect = useRef<any>(null)
  const inputRef = useRef<any>(null)
  const insets = useSafeAreaInsets()

  useImperativeHandle(ref, () => inputRef.current)

  // web: the calendar by keyboard. It opens as its field takes the
  // focus. The down arrow, Enter and Space go into it; Tab goes on to the next
  // field and closes it; Escape closes it. A day picked with the keys, Escape or
  // the last Tab inside gives the focus back to the field, which stays closed.
  // Where the focus goes as the calendar opens or closes: 'content', 'field',
  // or 'stay'; without one it is as with the mouse
  const focusNextRef = useRef<'content' | 'field' | 'stay' | null>(null)
  const contentRef = useRef<any>(null)
  // the keys, not the mouse, were used inside last
  const byKeysRef = useRef(false)
  const focusingFieldRef = useRef(false)
  const closedByEscapeRef = useRef(false)

  function focusField () {
    focusingFieldRef.current = true
    inputRef.current?.focus?.()
    focusingFieldRef.current = false
  }

  // not scrolled to: it takes the focus before it has its place on the page
  const focusContent = useCallback(() => {
    const find = (selector: string) => contentRef.current?.querySelector?.(selector)
    const target = focusNextRef.current === 'content' &&
      (find('[role="gridcell"][tabindex="0"]') || find('[tabindex="0"]'))
    if (!target) return
    focusNextRef.current = null
    byKeysRef.current = true
    target.focus({ preventScroll: true })
  }, [])

  const setContent = useCallback((node: any) => {
    contentRef.current = node
    focusContent()
  }, [focusContent])

  function onDismiss () {
    onChangeVisible(false)
  }

  function getTimestampFromValue (value: any) {
    if (value?.nativeEvent?.timestamp) {
      return value.nativeEvent.timestamp
    }

    if (value instanceof Date) {
      return value.getTime()
    }

    return value
  }

  function showAndroidPicker () {
    const showTimepicker = (selectedDate: Date) => {
      ;(DateTimePickerAndroid as any).open({
        value: selectedDate,
        mode: 'time',
        display: 'time',
        is24Hour,
        onChange: (event: any, selectedTime: Date) => {
          if (event.type === 'set') {
            const finalDate = new Date(selectedDate)
            finalDate.setHours(selectedTime.getHours())
            finalDate.setMinutes(selectedTime.getMinutes())
            _onChangeDate(finalDate)
          } else {
            onDismiss()
          }
        }
      })
    }

    const showDatepicker = () => {
      ;(DateTimePickerAndroid as any).open({
        value: tempDate,
        mode: 'date',
        display: 'calendar',
        maximumDate: maxDate ? new Date(maxDate) : undefined,
        minimumDate: minDate ? new Date(minDate) : undefined,
        onChange: (event: any, selectedDate: Date) => {
          if (event.type === 'set') {
            if (mode === 'datetime') {
              showTimepicker(selectedDate)
            } else {
              _onChangeDate(selectedDate)
            }
          } else {
            onDismiss()
          }
        }
      })
    }

    switch (mode) {
      case 'date':
        showDatepicker()
        break
      case 'time':
        ;(DateTimePickerAndroid as any).open({
          value: tempDate,
          mode: 'time',
          display: 'clock',
          is24Hour,
          onChange: (event: any, selectedTime: Date) => {
            if (event.type === 'set') {
              _onChangeDate(selectedTime)
            } else {
              onDismiss()
            }
          }
        })
        break
      case 'datetime':
        showDatepicker()
        break
    }
  }

  let bindProps: any = useMemo(() => {
    if (typeof $visible !== 'undefined') return { $visible }
    if (typeof onRequestOpen === 'function' && typeof onRequestClose === 'function') {
      return {
        visible,
        onChangeVisible: (value: boolean) => {
          if (value) {
            onRequestOpen()
          } else {
            onRequestClose()
          }

          if (Platform.OS === 'android' && value) {
            showAndroidPicker()
          }
        }
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!bindProps) {
    $visible = $(false)
    bindProps = { $visible }
  }

  let { onChangeVisible } = bindProps
  ;({ visible, onChangeVisible } = useBind({ $visible, visible, onChangeVisible }) as any)

  const [tempDate, setTempDate] = useTempDate({ visible: !!visible, date, timezone: timezone as any, moment })

  useEffect(() => {
    if (!visible) {
      const focusNext = focusNextRef.current
      focusNextRef.current = null
      byKeysRef.current = false
      if (focusNext === 'field') focusField()
      if (focusNext) return
    }
    // Prevent crashes when custom renderer passed via props: the focus isn't
    // moved to such a field, only on into the calendar, for a key that asks
    if (renderInput) {
      if (visible) focusContent()
      return
    }
    if (visible) {
      inputRef?.current?.focus?.()
      // opened again before it was gone, its content is still there
      focusContent()
    } else {
      inputRef?.current?.blur?.()
    }
  }, [visible, renderInput, focusContent])

  const exactLocale = useMemo(() => {
    const locales = moment.locales()
    const _locale = locale ?? getLocale()
    return locales.includes(_locale) ? _locale : 'en'
  }, [locale, moment])

  const _dateFormat = useMemo(() => {
    if (dateFormat) return dateFormat
    if (mode === 'datetime') {
      return (moment().locale(exactLocale))._locale._longDateFormat.L + ' ' +
      (moment().locale(exactLocale))._locale._longDateFormat.LT
    }

    if (mode === 'date') return (moment().locale(exactLocale))._locale._longDateFormat.L
    if (mode === 'time') return (moment().locale(exactLocale))._locale._longDateFormat.LT
  }, [mode, dateFormat, exactLocale, moment])

  useEffect(() => {
    if (typeof date === 'undefined') {
      setTextInput('')
      return
    }

    const value = +moment.tz(date, timezone).seconds(0).milliseconds(0)
    setTextInput(moment.tz(value, timezone).format(_dateFormat))
    setTempDate(new Date(value))
  }, [date, timezone, _dateFormat, setTempDate, moment])

  function _onChangeDate (value: any) {
    const timestamp = getTimestampFromValue(value)
    onChangeDate && onChangeDate(timestamp)
    if (byKeysRef.current) closeByKey('field')
    else onChangeVisible(false)
  }

  function closeByKey (focusNext: 'field' | 'stay') {
    focusNextRef.current = focusNext
    onChangeVisible(false)
  }

  // react-native-web's TextInput calls onKeyPress for every key that goes down;
  // a field drawn by `renderInput` that is no text input gives it as onKeyDown
  function onFieldKeyPress (event: any) {
    if (visible && event.key === 'Tab') return closeByKey('stay')
    if (visible && event.key === 'Escape') {
      closedByEscapeRef.current = true
      return closeByKey('stay')
    }
    if (!['ArrowDown', 'Enter', ' '].includes(event.key)) return
    event.preventDefault()
    focusNextRef.current = 'content'
    if (visible) focusContent()
    else onChangeVisible(true)
  }

  // the Escape that closed the calendar doesn't close a dialog around the field
  // too (react-native-web's Modal closes as the key comes up)
  function onFieldKeyUp (event: any) {
    if (event.key !== 'Escape' || !closedByEscapeRef.current) return
    closedByEscapeRef.current = false
    event.stopPropagation()
  }

  function onContentKeyDown (event: any) {
    byKeysRef.current = true
    if (event.key === 'Escape') {
      event.stopPropagation()
      closedByEscapeRef.current = true
      return closeByKey('field')
    }
    if (event.key !== 'Tab') return
    const stops = Array.from(contentRef.current.querySelectorAll('[tabindex="0"]:not([disabled])'))
    if (event.target !== (event.shiftKey ? stops[0] : stops[stops.length - 1])) return
    event.preventDefault()
    closeByKey('field')
  }

  function _onPressIn (...args: any[]) {
    if (focusingFieldRef.current) return
    if (Platform.OS === 'android') {
      showAndroidPicker()
    }

    onChangeVisible(true)

    onPressIn && onPressIn(...args)
  }

  const inputProps: Record<string, any> = {
    style,
    ref: inputRef,
    disabled,
    readonly,
    size,
    placeholder,
    _hasError,
    value: textInput,
    testID,
    ...props
  }

  if (Platform.OS === 'web') {
    inputProps.editable = false
    inputProps.onFocus = _onPressIn
    if (textInput) inputProps['aria-valuetext'] = textInput
    if (mode !== 'time') inputProps['aria-haspopup'] = 'grid'
    inputProps.onKeyPress = onFieldKeyPress
    inputProps.onKeyUp = onFieldKeyUp
    // closed by a key, the field still has the focus: a click opens it again
    inputProps.onClick = () => { if (!visible) _onPressIn() }
  }

  if (Platform.OS === 'android') {
    inputProps.onFocus = _onPressIn
    // Hide cursor for android
    inputProps.cursorColor = 'transparent'
  }

  if (Platform.OS === 'ios') {
    inputProps.onPressIn = _onPressIn
  }

  function handleRenderedInputPress (value: boolean) {
    if (Platform.OS === 'android' && value) {
      showAndroidPicker()
    }

    onChangeVisible(value)
  }

  const caption = pug`
    if renderInput
      = renderInput(Object.assign({ onChangeVisible: handleRenderedInputPress }, inputProps))
    else
      TextInput(
        showSoftInputOnFocus=false
        secondaryIcon=textInput && !renderInput ? faTimesCircle : undefined,
        onSecondaryIconPress=() => onChangeDate && onChangeDate()
        ...inputProps
      )
  `

  function renderPopoverContent (): ReactNode {
    return pug`
      Div.content(
        ref=setContent
        onKeyDown=Platform.OS === 'web' ? onContentKeyDown : undefined
        onMouseDown=Platform.OS === 'web' ? () => { byKeysRef.current = false } : undefined
        style={
          paddingBottom: (media.tablet && Platform.OS === 'ios') ? 0 : insets.bottom,
          ...contentStyle
        }
      )
        if Platform.OS === 'web'
          if (mode === 'date') || (mode === 'datetime')
            Calendar(
              date=tempDate
              exactLocale=exactLocale
              disabledDays=disabledDays
              locale=locale
              maxDate=maxDate
              minDate=minDate
              range=range
              timezone=timezone
              testID=calendarTestID
              onChangeDate=(newDate) => {
                setTempDate(newDate)
                if (mode === 'date') _onChangeDate(newDate)
              }
            )

          if mode === 'datetime'
            Divider.divider

          if (mode === 'time') || (mode === 'datetime')
            TimeSelect(
              date=tempDate
              ref=refTimeSelect
              maxDate=maxDate
              minDate=minDate
              timezone=timezone
              exactLocale=exactLocale
              is24Hour=is24Hour
              timeInterval=timeInterval
              onChangeDate=(newTime) => {
                const finalDate = new Date(tempDate)
                finalDate.setHours(new Date(newTime).getHours())
                finalDate.setMinutes(new Date(newTime).getMinutes())
                _onChangeDate(finalDate)
              }
              onTabStop=focusContent
            )
        else if Platform.OS === 'ios'
          Div.actions(row)
            Button(
              size='s'
              color='secondary'
              variant='text'
              onPress=() => {
                onDismiss()
              }
            ) Cancel
            Button(
              size='s'
              color='primary'
              variant='text'
              onPress=() => {
                _onChangeDate(tempDate)
              }
            ) Done
          RNDateTimePicker.rnPicker(
            value=tempDate
            display=display
            is24Hour=is24Hour
            disabled=disabled
            mode=mode
            themeVariant='light'
            textColor='#000000cc'
            maximumDate=maxDate ? new Date(maxDate) : undefined
            minimumDate=minDate ? new Date(minDate) : undefined
            timeZoneName=timezone
            onChange=(event, selectedDate) => {
              if (event.type !== 'dismissed') {
                setTempDate(selectedDate)
              }
            }
          )
    `
  }

  function renderWrapper (children: ReactNode): ReactNode {
    return pug`
      Div.popoverWrapper
        Div.popoverOverlay(
          feedback=false
          accessible=false
          tabIndex=-1
          aria-hidden
          onPress=() => onChangeVisible(false)
        )
        = children
    `
  }

  const abstractPopoverTestID =
    testID != null && String(testID) !== ''
      ? `${String(testID)}-popover`
      : calendarTestID != null && String(calendarTestID) !== ''
        ? `${String(calendarTestID)}-popover`
        : undefined

  return pug`
    // Android datetimepicker rendered inside its own modal
    if Platform.OS === 'android'
      = caption
    else
      if media.tablet
        = caption
        AbstractPopover.popover(
          visible=visible
          anchorRef=inputRef
          renderWrapper=renderWrapper
          testID=abstractPopoverTestID
        )= renderPopoverContent()
      else
        = caption
        Drawer.drawer(
          visible=visible
          position='bottom'
          swipeStyleName='swipe'
          AreaComponent=Div
          onDismiss=onDismiss
        )= renderPopoverContent()
  `
}

function useTempDate ({
  visible,
  date,
  timezone,
  moment
}: {
  visible: boolean
  date?: number
  timezone: string
  moment: any
}) {
  const [tempDate, setTempDate] = useState(getTempDate(date, timezone, moment))

  useEffect(() => {
    const tempDate = getTempDate(date, timezone, moment)
    setTempDate(tempDate)
  }, [visible, date, timezone, moment])

  return [tempDate, setTempDate] as const
}

function getTempDate (date: number | undefined, timezone: string, moment: any) {
  return date
    ? new Date(+moment.tz(date, timezone).seconds(0).milliseconds(0))
    : new Date()
}
