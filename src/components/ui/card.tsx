import * as React from 'react'
import { cn } from '@/utils/cn'

export function Card(props: Readonly<React.HTMLAttributes<HTMLDivElement>>) {
  const { className, ...rest } = props
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-[0_18px_60px_-32px_rgba(15,23,42,0.28)] dark:border-slate-800 dark:bg-slate-900',
        className,
      )}
      {...rest}
    />
  )
}
