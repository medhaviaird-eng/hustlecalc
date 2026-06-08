"use client"

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react"
import { X, AlertCircle, CheckCircle, AlertTriangle, Info } from "lucide-react"

export type ToastType = "success" | "error" | "warning" | "info"

export interface Toast {
  id: string
  type: ToastType
  message: string
  duration?: number
}

interface ToastContextValue {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, "id">) => void
  removeToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return context
}

const toastIcons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

const toastStyles = {
  success: {
    bg: "bg-[var(--color-success)]/10",
    border: "border-[var(--color-success)]/30",
    icon: "text-[var(--color-success)]",
  },
  error: {
    bg: "bg-[var(--color-error)]/10",
    border: "border-[var(--color-error)]/30",
    icon: "text-[var(--color-error)]",
  },
  warning: {
    bg: "bg-[var(--color-warning)]/10",
    border: "border-[var(--color-warning)]/30",
    icon: "text-[var(--color-warning)]",
  },
  info: {
    bg: "bg-[var(--color-info)]/10",
    border: "border-[var(--color-info)]/30",
    icon: "text-[var(--color-info)]",
  },
}

interface ToastItemProps {
  toast: Toast
  onClose: () => void
}

function ToastItem({ toast, onClose }: ToastItemProps) {
  const Icon = toastIcons[toast.type]
  const styles = toastStyles[toast.type]

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-lg border backdrop-blur-sm shadow-lg animate-in slide-in-from-top-2 fade-in duration-300 ${styles.bg} ${styles.border}`}
      role="alert"
    >
      <Icon className={`w-5 h-5 flex-shrink-0 ${styles.icon}`} />
      <p className="flex-1 text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
        {toast.message}
      </p>
      <button
        onClick={onClose}
        className="p-1 rounded hover:bg-[var(--color-text-primary)]/10 transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
      </button>
    </div>
  )
}

interface ToastProviderProps {
  children: ReactNode
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const addToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).substring(2, 9)
    const newToast: Toast = { ...toast, id }

    setToasts((prev) => [...prev, newToast])

    const duration = toast.duration ?? 5000
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, duration)
    }
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <div
        className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        aria-live="polite"
        aria-label="Notifications"
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  )
}