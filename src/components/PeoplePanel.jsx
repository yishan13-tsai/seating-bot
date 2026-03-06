import { useState } from 'react'
import { generateId } from '../utils'

export default function PeoplePanel({ people, onChange }) {
  const [mode, setMode] = useState('paste') // 'paste' | 'number' | 'manual'
  const [pasteText, setPasteText] = useState('')
  const [numConfig, setNumConfig] = useState({ start: 1, end: 30, prefix: '' })
  const [manualName, setManualName] = useState('')

  const applyPaste = () => {
    const names = pasteText
      .split(/[\n,，、]/)
      .map((n) => n.trim())
      .filter(Boolean)
    if (!names.length) return
    const newPeople = names.map((name) => ({ id: generateId(), name }))
    onChange(newPeople)
  }

  const applyNumbers = () => {
    const { start, end, prefix } = numConfig
    const newPeople = []
    for (let i = start; i <= end; i++) {
      newPeople.push({ id: generateId(), name: `${prefix}${i}` })
    }
    onChange(newPeople)
  }

  const addManual = () => {
    const name = manualName.trim()
    if (!name) return
    onChange([...people, { id: generateId(), name }])
    setManualName('')
  }

  const removePerson = (id) => onChange(people.filter((p) => p.id !== id))

  const movePerson = (id, dir) => {
    const idx = people.findIndex((p) => p.id === id)
    if (idx < 0) return
    const next = [...people]
    const swap = idx + dir
    if (swap < 0 || swap >= next.length) return
    ;[next[idx], next[swap]] = [next[swap], next[idx]]
    onChange(next)
  }

  const clearAll = () => onChange([])

  return (
    <div className="panel">
      <h2 className="panel-title">輸入名單</h2>
      <p className="panel-desc">選擇輸入方式，加入所有參與者</p>

      <div className="mode-tabs">
        {[
          { id: 'paste', label: '貼上名單' },
          { id: 'number', label: '產生編號' },
          { id: 'manual', label: '逐一新增' },
        ].map((m) => (
          <button
            key={m.id}
            className={`mode-tab ${mode === m.id ? 'active' : ''}`}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="mode-content">
        {mode === 'paste' && (
          <div className="input-group">
            <p className="input-hint">每行一個名字，或用逗號、頓號分隔</p>
            <textarea
              className="paste-area"
              placeholder={'例如：\n小明\n小華\n阿花\n\n或：小明, 小華, 阿花'}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={8}
            />
            <button className="btn btn-primary" onClick={applyPaste}>
              確認匯入 ({pasteText.split(/[\n,，、]/).filter((s) => s.trim()).length} 人)
            </button>
          </div>
        )}

        {mode === 'number' && (
          <div className="input-group">
            <p className="input-hint">產生連續編號，可加上前綴（例如「座位」→ 座位1、座位2...）</p>
            <div className="num-config">
              <label>
                前綴（可留空）
                <input
                  type="text"
                  value={numConfig.prefix}
                  onChange={(e) => setNumConfig((c) => ({ ...c, prefix: e.target.value }))}
                  placeholder="例如：座位、學生"
                />
              </label>
              <label>
                起始編號
                <input
                  type="number"
                  min={0}
                  value={numConfig.start}
                  onChange={(e) => setNumConfig((c) => ({ ...c, start: Number(e.target.value) }))}
                />
              </label>
              <label>
                結束編號
                <input
                  type="number"
                  min={numConfig.start}
                  value={numConfig.end}
                  onChange={(e) => setNumConfig((c) => ({ ...c, end: Number(e.target.value) }))}
                />
              </label>
            </div>
            <div className="num-preview">
              預覽：{numConfig.prefix}{numConfig.start}、{numConfig.prefix}{numConfig.start + 1}、...、{numConfig.prefix}{numConfig.end}
              （共 {Math.max(0, numConfig.end - numConfig.start + 1)} 人）
            </div>
            <button className="btn btn-primary" onClick={applyNumbers}>
              產生編號
            </button>
          </div>
        )}

        {mode === 'manual' && (
          <div className="input-group">
            <div className="manual-add">
              <input
                type="text"
                className="manual-input"
                placeholder="輸入姓名後按 Enter 或點加入"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addManual()}
              />
              <button className="btn btn-primary" onClick={addManual}>
                加入
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="people-list-header">
        <span className="people-count">名單（{people.length} 人）</span>
        {people.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={clearAll}>
            清除全部
          </button>
        )}
      </div>

      {people.length === 0 ? (
        <div className="empty-list">尚未加入任何人</div>
      ) : (
        <ul className="people-list">
          {people.map((p, idx) => (
            <li key={p.id} className="person-item">
              <span className="person-index">{idx + 1}</span>
              <span className="person-name">{p.name}</span>
              <div className="person-actions">
                <button
                  className="icon-btn"
                  onClick={() => movePerson(p.id, -1)}
                  disabled={idx === 0}
                  title="上移"
                >
                  ↑
                </button>
                <button
                  className="icon-btn"
                  onClick={() => movePerson(p.id, 1)}
                  disabled={idx === people.length - 1}
                  title="下移"
                >
                  ↓
                </button>
                <button
                  className="icon-btn danger"
                  onClick={() => removePerson(p.id)}
                  title="移除"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
