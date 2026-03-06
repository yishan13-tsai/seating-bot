import { useState } from 'react'
import { generateId, CONSTRAINT_TYPES } from '../utils'
import SearchableSelect from './SearchableSelect'

export default function ConstraintPanel({ people, constraints, onChange }) {
  const [form, setForm] = useState({ personA: '', type: 'apart', personB: '' })
  const [error, setError] = useState('')

  const addConstraint = () => {
    setError('')
    if (!form.personA || !form.personB) {
      setError('請選擇兩位人員')
      return
    }
    if (form.personA === form.personB) {
      setError('不能選同一個人')
      return
    }
    const duplicate = constraints.find(
      (c) =>
        c.type === form.type &&
        ((c.personA === form.personA && c.personB === form.personB) ||
          (c.personA === form.personB && c.personB === form.personA))
    )
    if (duplicate) {
      setError('此限制已存在')
      return
    }
    onChange([...constraints, { id: generateId(), ...form }])
    setForm((f) => ({ ...f, personA: '', personB: '' }))
  }

  const remove = (id) => onChange(constraints.filter((c) => c.id !== id))

  const personMap = Object.fromEntries(people.map((p) => [p.id, p.name]))

  const typeMap = Object.fromEntries(CONSTRAINT_TYPES.map((t) => [t.value, t]))

  const grouped = CONSTRAINT_TYPES.map((t) => ({
    ...t,
    items: constraints.filter((c) => c.type === t.value),
  }))

  return (
    <div className="panel">
      <h2 className="panel-title">設定座位限制</h2>
      <p className="panel-desc">設定誰不能（或必須）坐在一起</p>

      <div className="constraint-form">
        <div className="constraint-form-row">
          <SearchableSelect
            value={form.personA}
            onChange={(v) => setForm((f) => ({ ...f, personA: v }))}
            options={people.map((p) => ({ value: p.id, label: p.name }))}
            placeholder="選擇 A"
          />

          <div className="constraint-type-group">
            {CONSTRAINT_TYPES.map((t) => (
              <button
                key={t.value}
                className={`type-btn ${form.type === t.value ? 'active' : ''}`}
                style={{ '--type-color': t.color }}
                onClick={() => setForm((f) => ({ ...f, type: t.value }))}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          <SearchableSelect
            value={form.personB}
            onChange={(v) => setForm((f) => ({ ...f, personB: v }))}
            options={people
              .filter((p) => p.id !== form.personA)
              .map((p) => ({ value: p.id, label: p.name }))}
            placeholder="選擇 B"
          />

          <button className="btn btn-primary" onClick={addConstraint}>
            新增
          </button>
        </div>
        {error && <div className="form-error">{error}</div>}
      </div>

      {constraints.length === 0 ? (
        <div className="empty-list">尚未設定任何限制（可跳過此步驟）</div>
      ) : (
        <div className="constraints-list">
          {grouped.map((group) =>
            group.items.length === 0 ? null : (
              <div key={group.value} className="constraint-group">
                <div className="constraint-group-title" style={{ color: group.color }}>
                  {group.icon} {group.label}（{group.items.length}）
                </div>
                {group.items.map((c) => (
                  <div key={c.id} className="constraint-item">
                    <span className="constraint-tag" style={{ background: group.color + '22', color: group.color }}>
                      {group.icon}
                    </span>
                    <span className="constraint-names">
                      <strong>{personMap[c.personA]}</strong>
                      <span className="constraint-connector"> {group.label} </span>
                      <strong>{personMap[c.personB]}</strong>
                    </span>
                    <button className="icon-btn danger" onClick={() => remove(c.id)}>
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      <div className="constraint-tip">
        <div className="tip-title">說明</div>
        <ul>
          <li>「不想坐在一起」：系統自動排位時，會盡量讓兩人不相鄰</li>
          <li>「想坐在一起」：系統會盡量讓兩人相鄰（辦桌則為同桌）</li>
          <li>拖曳排位時，違反限制的座位會標示警告</li>
        </ul>
      </div>
    </div>
  )
}
