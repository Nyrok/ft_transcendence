import { useState, type ChangeEvent } from 'react'

type Errors<T> = Partial<Record<keyof T, string>>

// Field values and their errors, shown once the form has been submitted.
export function useForm<T extends Record<string, string>>(initial: T, validate: (values: T) => Errors<T>) {
  const [values, setValues] = useState(initial)
  const [submitted, setSubmitted] = useState(false)
  const errors = validate(values)

  return {
    values,
    bind: (name: keyof T & string) => ({
      name,
      value: values[name],
      onChange: (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [name]: e.target.value }),
      error: submitted ? (errors[name] ?? '') : '',
    }),
    isValid() {
      setSubmitted(true)
      return !Object.values(errors).some(Boolean)
    },
    reset() {
      setValues(initial)
      setSubmitted(false)
    },
  }
}
