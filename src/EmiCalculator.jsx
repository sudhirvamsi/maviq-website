import { useEffect, useState } from 'react'
import { loan } from './shared.js'

/** Same formula as the app. */
export function emi(principal, yearlyRate, months) {
  const r = yearlyRate / 1200
  if (r === 0) return principal / months
  const growth = (1 + r) ** months
  return (principal * r * growth) / (growth - 1)
}

const rupees = (v, digits = 0) => '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })

function Slider({ label, value, text, onChange, ...range }) {
  const filled = ((value - range.min) / (range.max - range.min)) * 100
  return (
    <label className="slider">
      <span>{label}<output>{text}</output></span>
      <input type="range" value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} style={{ '--filled': `${filled}%` }} {...range} />
    </label>
  )
}

export default function EmiCalculator() {
  const [amount, setAmount] = useState(500000)
  const [rate, setRate] = useState(9.5)
  const [years, setYears] = useState(5)
  const monthly = emi(amount, rate, years * 12)
  const total = monthly * years * 12
  useEffect(() => { Object.assign(loan, { amount, interest: total - amount }) }, [amount, total])
  return (
    <div className="emi" data-reveal>
      <div className="result">
        <p>Monthly EMI</p>
        <strong>{rupees(monthly, 2)}</strong>
        <p className="parts"><span className="lent">{rupees(amount)} loan</span><span className="cost">{rupees(total - amount)} interest</span></p>
        <p>{rupees(total)} to pay in all</p>
      </div>
      <div className="sliders">
        <Slider label="Loan amount" value={amount} text={rupees(amount)} onChange={setAmount} min={50000} max={5000000} step={50000} />
        <Slider label="Interest per year" value={rate} text={`${rate}%`} onChange={setRate} min={5} max={24} step={0.1} />
        <Slider label="Duration" value={years} text={years === 1 ? '1 year' : `${years} years`} onChange={setYears} min={1} max={30} step={1} />
      </div>
    </div>
  )
}
