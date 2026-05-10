"use client"

import { useToast } from "./ToastProvider"

export interface CalculationError {
  field?: string
  message: string
}

export function useCalculationError() {
  const { addToast } = useToast()

  const showError = (error: CalculationError | CalculationError[]) => {
    const errors = Array.isArray(error) ? error : [error]
    errors.forEach((err) => {
      addToast({
        type: "error",
        message: err.field ? `${err.field}: ${err.message}` : err.message,
        duration: 6000,
      })
    })
  }

  return { showError }
}