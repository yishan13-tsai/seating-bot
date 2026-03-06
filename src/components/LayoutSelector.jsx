import { useState } from 'react'
import { LAYOUT_TEMPLATES } from '../utils'

// Default room list for room layout
function defaultRooms(count, capacity) {
  return Array.from({ length: count }, (_, i) => ({
    name: `房間 ${i + 1}`,
    capacity,
  }))
}

export default function LayoutSelector({ layout, onChange }) {
  const [customConfig, setCustomConfig] = useState({ rows: 5, cols: 6 })
  const [busRows, setBusRows] = useState(10)
  const [banquetConfig, setBanquetConfig] = useState({ tables: 8, seatsPerTable: 10 })
  const [roomList, setRoomList] = useState(defaultRooms(6, 4))
  const [selectedId, setSelectedId] = useState(layout?.id ?? null)

  const buildRoomConfig = (rooms) => ({ rooms: rooms.length, roomList: rooms })

  const select = (tpl) => {
    setSelectedId(tpl.id)
    let config = { ...tpl.config }
    if (tpl.id === 'bus') config = { rows: busRows }
    if (tpl.id === 'banquet') config = { ...banquetConfig }
    if (tpl.id === 'room') config = buildRoomConfig(roomList)
    if (tpl.id === 'custom') config = { ...customConfig }
    onChange({ ...tpl, config })
  }

  const updateBus = (rows) => {
    setBusRows(rows)
    if (selectedId === 'bus') {
      const tpl = LAYOUT_TEMPLATES.find((t) => t.id === 'bus')
      onChange({ ...tpl, config: { rows } })
    }
  }

  const updateBanquet = (key, val) => {
    const next = { ...banquetConfig, [key]: val }
    setBanquetConfig(next)
    if (selectedId === 'banquet') {
      const tpl = LAYOUT_TEMPLATES.find((t) => t.id === 'banquet')
      onChange({ ...tpl, config: next })
    }
  }

  const updateCustom = (key, val) => {
    const next = { ...customConfig, [key]: val }
    setCustomConfig(next)
    if (selectedId === 'custom') {
      const tpl = LAYOUT_TEMPLATES.find((t) => t.id === 'custom')
      onChange({ ...tpl, config: next })
    }
  }

  const updateRoomList = (next) => {
    setRoomList(next)
    if (selectedId === 'room') {
      const tpl = LAYOUT_TEMPLATES.find((t) => t.id === 'room')
      onChange({ ...tpl, config: buildRoomConfig(next) })
    }
  }

  const addRoom = () => {
    updateRoomList([...roomList, { name: `房間 ${roomList.length + 1}`, capacity: 4 }])
  }

  const removeRoom = (idx) => {
    const next = roomList.filter((_, i) => i !== idx)
    updateRoomList(next)
  }

  const updateRoom = (idx, key, val) => {
    const next = roomList.map((r, i) => (i === idx ? { ...r, [key]: val } : r))
    updateRoomList(next)
  }

  const setAllCapacity = (cap) => {
    const next = roomList.map((r) => ({ ...r, capacity: cap }))
    updateRoomList(next)
  }

  return (
    <div className="panel">
      <h2 className="panel-title">選擇座位格式</h2>
      <p className="panel-desc">請選擇最符合你場地的座位排列方式</p>

      <div className="layout-grid">
        {LAYOUT_TEMPLATES.map((tpl) => (
          <div
            key={tpl.id}
            className={`layout-card ${selectedId === tpl.id ? 'selected' : ''}`}
            onClick={() => select(tpl)}
          >
            <div className="layout-icon">{tpl.icon}</div>
            <div className="layout-name">{tpl.name}</div>
            <div className="layout-desc">{tpl.description}</div>

            {selectedId === tpl.id && tpl.id === 'bus' && (
              <div className="layout-config" onClick={(e) => e.stopPropagation()}>
                <label>
                  排數
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={busRows}
                    onChange={(e) => updateBus(Number(e.target.value))}
                  />
                </label>
                <span className="config-hint">共 {busRows * 4} 個座位</span>
              </div>
            )}

            {selectedId === tpl.id && tpl.id === 'banquet' && (
              <div className="layout-config" onClick={(e) => e.stopPropagation()}>
                <label>
                  桌數
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={banquetConfig.tables}
                    onChange={(e) => updateBanquet('tables', Number(e.target.value))}
                  />
                </label>
                <label>
                  每桌人數
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={banquetConfig.seatsPerTable}
                    onChange={(e) => updateBanquet('seatsPerTable', Number(e.target.value))}
                  />
                </label>
                <span className="config-hint">
                  共 {banquetConfig.tables * banquetConfig.seatsPerTable} 個座位
                </span>
              </div>
            )}

            {selectedId === tpl.id && tpl.id === 'custom' && (
              <div className="layout-config" onClick={(e) => e.stopPropagation()}>
                <label>
                  行數
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={customConfig.rows}
                    onChange={(e) => updateCustom('rows', Number(e.target.value))}
                  />
                </label>
                <label>
                  列數
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={customConfig.cols}
                    onChange={(e) => updateCustom('cols', Number(e.target.value))}
                  />
                </label>
                <span className="config-hint">
                  共 {customConfig.rows * customConfig.cols} 個座位
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Room config — expanded section outside the card because it's large */}
      {selectedId === 'room' && (
        <div className="room-config-section">
          <div className="room-config-header">
            <h3 className="room-config-title">🏨 房間設定</h3>
            <div className="room-config-actions">
              <span className="config-hint" style={{ marginRight: 8 }}>
                全部設為
                <input
                  type="number"
                  min={1}
                  max={20}
                  defaultValue={4}
                  style={{ width: 48, margin: '0 4px', padding: '2px 6px', border: '1px solid #E2E8F0', borderRadius: 6, fontSize: 13 }}
                  onChange={(e) => setAllCapacity(Number(e.target.value))}
                />
                人
              </span>
              <button className="btn btn-secondary btn-sm" onClick={addRoom}>
                + 新增房間
              </button>
            </div>
          </div>

          <div className="room-config-list">
            {roomList.map((room, idx) => (
              <div key={idx} className="room-config-item">
                <span className="room-config-index">{idx + 1}</span>
                <input
                  className="room-config-name"
                  type="text"
                  value={room.name}
                  onChange={(e) => updateRoom(idx, 'name', e.target.value)}
                  placeholder={`房間 ${idx + 1}`}
                />
                <label className="room-config-cap">
                  <span>人數上限</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={room.capacity}
                    onChange={(e) => updateRoom(idx, 'capacity', Number(e.target.value))}
                  />
                </label>
                <button
                  className="icon-btn danger"
                  onClick={() => removeRoom(idx)}
                  disabled={roomList.length <= 1}
                  title="刪除"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div className="config-hint" style={{ marginTop: 8 }}>
            共 {roomList.length} 間房，合計 {roomList.reduce((s, r) => s + r.capacity, 0)} 個床位
          </div>
        </div>
      )}

      {selectedId && selectedId !== 'room' && (
        <div className="preview-section">
          <LayoutPreview
            type={LAYOUT_TEMPLATES.find((t) => t.id === selectedId)?.type}
            config={
              selectedId === 'bus'
                ? { rows: busRows }
                : selectedId === 'banquet'
                ? banquetConfig
                : selectedId === 'custom'
                ? customConfig
                : LAYOUT_TEMPLATES.find((t) => t.id === selectedId)?.config
            }
          />
        </div>
      )}
    </div>
  )
}

function LayoutPreview({ type, config }) {
  if (!type || !config) return null

  if (type === 'bus') {
    const previewRows = Math.min(config.rows, 6)
    return (
      <div className="preview-box">
        <div className="preview-label">預覽</div>
        <div className="bus-preview">
          <div className="bus-driver">司機</div>
          {Array.from({ length: previewRows }, (_, r) => (
            <div key={r} className="bus-row">
              <span className="bus-row-num">{r + 1}</span>
              <div className="bus-left">
                <div className="bus-seat">A</div>
                <div className="bus-seat">B</div>
              </div>
              <div className="bus-aisle" />
              <div className="bus-right">
                <div className="bus-seat">C</div>
                <div className="bus-seat">D</div>
              </div>
            </div>
          ))}
          {config.rows > 6 && <div className="preview-more">... 共 {config.rows} 排</div>}
        </div>
      </div>
    )
  }

  if (type === 'banquet') {
    const previewTables = Math.min(config.tables, 4)
    return (
      <div className="preview-box">
        <div className="preview-label">預覽</div>
        <div className="banquet-preview">
          {Array.from({ length: previewTables }, (_, t) => (
            <div key={t} className="banquet-table-preview">
              <div className="banquet-circle">第 {t + 1} 桌</div>
            </div>
          ))}
          {config.tables > 4 && <div className="preview-more">... 共 {config.tables} 桌</div>}
        </div>
      </div>
    )
  }

  if (type === 'grid' || type === 'custom') {
    const previewRows = Math.min(config.rows, 5)
    const previewCols = Math.min(config.cols, 6)
    return (
      <div className="preview-box">
        <div className="preview-label">預覽</div>
        <div className="grid-preview">
          {Array.from({ length: previewRows }, (_, r) => (
            <div key={r} className="grid-preview-row">
              {Array.from({ length: previewCols }, (_, c) => (
                <div key={c} className="grid-preview-seat" />
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return null
}
