import { useState } from 'react'
import { formatNumber } from './quantity.ts'
import { useShopping } from './storage.ts'

export function Header() {
  const [{ recipes }] = useShopping()
  const count = Object.keys(recipes).length
  return (
    <header className="site">
      <a className="brand" href="/">Chef Basile</a>
      <a className="pill" href="/courses">Courses{count > 0 && ` (${count})`}</a>
    </header>
  )
}

type StepperProps = { value: number; unit: string; base: number; onChange: (value: number) => void }

export function Stepper({ value, unit, base, onChange }: StepperProps) {
  // Un fond de tarte se compte par demi, 30 petits choux par cinq.
  const step = base <= 2 ? 0.5 : base >= 20 ? 5 : 1
  return (
    <div className="stepper">
      <button type="button" aria-label="Moins" disabled={value <= step} onClick={() => onChange(Math.max(step, value - step))}>
        −
      </button>
      <output>
        <strong>{formatNumber(value)}</strong> {unit}
      </output>
      <button type="button" aria-label="Plus" onClick={() => onChange(value + step)}>+</button>
    </div>
  )
}

export function ShareButton({ label, data }: { label: string; data: ShareData }) {
  const [message, setMessage] = useState('')

  async function share() {
    try {
      if (navigator.share) return await navigator.share(data)
      await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join('\n'))
      setMessage('Copié')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setMessage('Partage impossible')
    }
  }

  return (
    <>
      <button type="button" className="pill" onClick={share}>{label}</button>
      <span role="status">{message}</span>
    </>
  )
}
