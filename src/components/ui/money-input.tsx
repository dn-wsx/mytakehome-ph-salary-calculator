import type {
  Control,
  FieldPath,
  FieldValues,
} from 'react-hook-form'
import { Controller } from 'react-hook-form'
import { formatCurrencyInput, normalizeCurrencyInput } from '@/utils/currencyInput'
import { Input, type InputProps } from './input'

interface MoneyInputProps<TFieldValues extends FieldValues> {
  readonly control: Control<TFieldValues>
  readonly name: FieldPath<TFieldValues>
  readonly id: string
  readonly className?: string
  readonly placeholder?: string
  readonly ariaInvalid?: InputProps['aria-invalid']
}

export function MoneyInput<TFieldValues extends FieldValues>(
  props: Readonly<MoneyInputProps<TFieldValues>>,
) {
  const {
    control,
    name,
    id,
    className,
    placeholder,
    ariaInvalid,
  } = props

  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Input
          {...field}
          id={id}
          inputMode="decimal"
          value={formatCurrencyInput(String(field.value ?? ''))}
          onChange={(event) => {
            field.onChange(normalizeCurrencyInput(event.target.value))
          }}
          className={className}
          placeholder={placeholder}
          aria-invalid={ariaInvalid}
        />
      )}
    />
  )
}
