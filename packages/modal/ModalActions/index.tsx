import React, { useEffect, useRef, type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import { pug, observer } from 'startupjs'
import { themed } from '@startupjs-ui/core'
import Div from '@startupjs-ui/div'
import Button from '@startupjs-ui/button'
import './index.cssx.styl'

export const DEFAULT_CANCEL_LABEL = 'Cancel'
export const DEFAULT_CONFIRM_LABEL = 'Confirm'

export const _PropsJsonSchema = {/* ModalActionsProps */}

export interface ModalActionsProps {
  /** Custom styles applied to the actions container */
  style?: StyleProp<ViewStyle>
  /** Custom actions content */
  children?: ReactNode
  /** Text for cancel button @default 'Cancel' */
  cancelLabel?: string
  /** Text for confirm button @default 'Confirm' */
  confirmLabel?: string
  /** Color of the confirm button, e.g. 'error' for one that destroys data @default 'primary' */
  confirmColor?: string
  /** Focus the cancel button once shown, so Enter doesn't confirm a choice that destroys data @default false */
  focusCancel?: boolean
  /** Cancel button handler */
  onCancel?: (event: any) => void | Promise<void>
  /** Confirm button handler */
  onConfirm?: (event: any) => void | Promise<void>
  /** Test identifier */
  testID?: string
}

function ModalActions ({
  style,
  children,
  cancelLabel = DEFAULT_CANCEL_LABEL,
  confirmLabel = DEFAULT_CONFIRM_LABEL,
  confirmColor,
  focusCancel = false,
  onCancel,
  onConfirm,
  testID
}: ModalActionsProps): ReactNode {
  const cancelRef = useRef<any>(null)
  // the safe choice takes the focus once the actions are shown (they mount
  // with the dialog): a destructive confirm is never one Enter away
  useEffect(() => {
    if (!focusCancel) return
    const timer = setTimeout(() => cancelRef.current?.focus?.(), 0)
    return () => { clearTimeout(timer) }
  }, [focusCancel])

  return pug`
    Div.root(row style=style testID=testID align='right')
      if children
        = children
      else
        if onCancel
          Button.action(
            ref=cancelRef
            color='primary'
            data-part='cancel'
            onPress=onCancel
          )= cancelLabel
        if onConfirm
          Button.action(
            color=confirmColor || 'primary'
            variant='flat'
            data-part='confirm'
            onPress=onConfirm
          )= confirmLabel
  `
}

export default observer(themed('ModalActions', ModalActions))
