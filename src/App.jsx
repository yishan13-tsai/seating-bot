import { useState, useMemo } from 'react'
import LayoutSelector from './components/LayoutSelector'
import PeoplePanel from './components/PeoplePanel'
import ConstraintPanel from './components/ConstraintPanel'
import SeatingChart from './components/SeatingChart'
import { generateSeats } from './utils'

const STEPS = ['選格式', '輸入名單', '設定限制', '排位子']

export default function App() {
  const [step, setStep] = useState(0)
  const [layout, setLayout] = useState(null)
  const [people, setPeople] = useState([])
  const [constraints, setConstraints] = useState([])
  const [assignments, setAssignments] = useState({})
  const [disabledSeats, setDisabledSeats] = useState(new Set())

  const seats = useMemo(() => generateSeats(layout), [layout])

  const canNext = () => {
    if (step === 0) return layout !== null
    if (step === 1) return people.length > 0
    return true
  }

  const handleLayoutChange = (newLayout) => {
    setLayout(newLayout)
    setAssignments({})
    setDisabledSeats(new Set())
  }

  const handlePeopleChange = (newPeople) => {
    setPeople(newPeople)
    const validIds = new Set(newPeople.map((p) => p.id))
    setAssignments((prev) => {
      const next = {}
      Object.entries(prev).forEach(([seatId, personId]) => {
        if (validIds.has(personId)) next[seatId] = personId
      })
      return next
    })
  }

  const goTo = (i) => {
    if (i < step) { setStep(i); return }
    if (i === step + 1 && canNext()) setStep(i)
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-title">
          <span className="header-icon">🪑</span>
          <h1>排位機器人</h1>
        </div>
        <nav className="step-nav">
          {STEPS.map((s, i) => (
            <button
              key={i}
              className={`step-btn ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}
              onClick={() => goTo(i)}
            >
              <span className="step-circle">{i < step ? '✓' : i + 1}</span>
              <span className="step-text">{s}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {step === 0 && <LayoutSelector layout={layout} onChange={handleLayoutChange} />}
        {step === 1 && <PeoplePanel people={people} onChange={handlePeopleChange} />}
        {step === 2 && (
          <ConstraintPanel
            people={people}
            constraints={constraints}
            onChange={setConstraints}
          />
        )}
        {step === 3 && (
          <SeatingChart
            layout={layout}
            seats={seats}
            people={people}
            constraints={constraints}
            assignments={assignments}
            onAssign={setAssignments}
            disabledSeats={disabledSeats}
            onDisabledChange={setDisabledSeats}
          />
        )}
      </main>

      <footer className="app-footer">
        {step > 0 && (
          <button className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
            ← 上一步
          </button>
        )}
        <div className="footer-info">
          {step === 1 && `已加入 ${people.length} 人`}
          {step === 2 && `${constraints.length} 項限制`}
          {step === 3 && `${seats.length} 個座位 / ${people.length} 人`}
        </div>
        {step < STEPS.length - 1 && (
          <button
            className="btn btn-primary"
            onClick={() => canNext() && setStep((s) => s + 1)}
            disabled={!canNext()}
          >
            下一步 →
          </button>
        )}
      </footer>
    </div>
  )
}
