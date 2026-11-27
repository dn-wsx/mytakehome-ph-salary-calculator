import * as React from 'react'
import { cn } from '@/utils/cn'

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {
  readonly htmlFor: string
}

export function Label(props: Readonly<LabelProps>) {
  const { className, htmlFor, ...rest } = props
  return (
    <label
      htmlFor={htmlFor}
      className={cn('text-sm font-semibold text-slate-700', className)}
      {...rest}
    />
  )
}
