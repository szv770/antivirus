import { useEffect, useRef, useId } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
}

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) return

    // Save the element that was focused before opening
    previousFocusRef.current = document.activeElement as HTMLElement

    // Focus first focusable element inside modal
    const focusFirst = () => {
      const el = cardRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE)
      if (el && el.length > 0) el[0].focus()
    }
    // Small timeout lets the DOM settle before focusing
    const timer = setTimeout(focusFirst, 16)

    // Escape key handler
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key === 'Tab') {
        const focusable = Array.from(
          cardRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault()
            last.focus()
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault()
            first.focus()
          }
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  // Restore focus when modal closes
  useEffect(() => {
    if (!isOpen && previousFocusRef.current) {
      previousFocusRef.current.focus()
      previousFocusRef.current = null
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(18,16,12,0.85)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        ref={cardRef}
        className="w-full max-w-md rounded-2xl p-6 space-y-4"
        style={{ background: '#12100C', border: '1px solid var(--gold-border)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Dialog'}
      >
        {title && (
          <h2
            id={titleId}
            className="text-xl"
            style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}
          >
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>
  )
}
