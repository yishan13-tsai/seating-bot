import { useState, useMemo, useRef } from 'react'
import {
  DndContext,
  DragOverlay,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { checkViolations, autoAssign, CONSTRAINT_TYPES } from '../utils'
import { exportCSV, exportImage, printLayout } from '../export'
import SeatSlot from './SeatSlot'
import DraggableChip from './DraggableChip'
import RoomLayout from './RoomLayout'

// ---- Pool droppable ----
function UnassignedPool({ people, activeDrag }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'POOL' })

  return (
    <div ref={setNodeRef} className={`unassigned-pool ${isOver ? 'pool-over' : ''}`}>
      <div className="pool-header">
        待排 <span className="pool-count">{people.length}</span>
      </div>
      {people.length === 0 ? (
        <div className="pool-empty">全部已就座</div>
      ) : (
        <div className="pool-chips">
          {people.map((p) => (
            <DraggableChip
              key={p.id}
              personId={p.id}
              name={p.name}
              fromSeatId={null}
              isDimmed={activeDrag?.personId === p.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ---- Bus layout ----
function BusLayout({ seats, seatProps }) {
  const rows = [...new Set(seats.map((s) => s.row))].sort((a, b) => a - b)
  return (
    <div className="bus-layout">
      <div className="bus-front-label">前方（司機）</div>
      <div className="bus-body">
        {rows.map((r) => {
          const left = seats.filter((s) => s.row === r && s.side === 'left').sort((a, b) => a.col - b.col)
          const right = seats.filter((s) => s.row === r && s.side === 'right').sort((a, b) => a.col - b.col)
          return (
            <div key={r} className="bus-row-layout">
              <span className="bus-row-label">{r}</span>
              <div className="bus-side">
                {left.map((s) => <SeatSlot key={s.id} seat={s} {...seatProps(s)} />)}
              </div>
              <div className="bus-aisle-gap" />
              <div className="bus-side">
                {right.map((s) => <SeatSlot key={s.id} seat={s} {...seatProps(s)} />)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---- Banquet layout ----
function BanquetLayout({ seats, seatProps }) {
  const tables = [...new Set(seats.map((s) => s.table))].sort((a, b) => a - b)
  return (
    <div className="banquet-layout">
      {tables.map((t) => {
        const tableSeats = seats.filter((s) => s.table === t)
        const total = tableSeats[0]?.totalSeats ?? tableSeats.length
        return (
          <div key={t} className="banquet-table-wrap">
            <div className="banquet-table">
              <div className="banquet-table-label">第 {t} 桌</div>
              {tableSeats.map((s) => {
                const angle = (s.seatNum / total) * 360 - 90
                const rad = (angle * Math.PI) / 180
                const x = Math.cos(rad) * 72
                const y = Math.sin(rad) * 72
                return (
                  <div
                    key={s.id}
                    className="banquet-seat-pos"
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                  >
                    <SeatSlot seat={s} {...seatProps(s)} />
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---- Grid layout ----
function GridLayout({ seats, seatProps }) {
  const rows = [...new Set(seats.map((s) => s.row))].sort((a, b) => a - b)
  return (
    <div className="grid-layout">
      <div className="grid-front-label">前方</div>
      {rows.map((r) => {
        const rowSeats = seats.filter((s) => s.row === r).sort((a, b) => a.col - b.col)
        return (
          <div key={r} className="grid-row">
            <span className="grid-row-label">{r}</span>
            {rowSeats.map((s) => <SeatSlot key={s.id} seat={s} {...seatProps(s)} />)}
          </div>
        )
      })}
    </div>
  )
}

// ---- Main ----
export default function SeatingChart({
  layout,
  seats,
  people,
  constraints,
  assignments,
  onAssign,
  disabledSeats,
  onDisabledChange,
}) {
  const [activeDrag, setActiveDrag] = useState(null)
  const [markingMode, setMarkingMode] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const chartScrollRef = useRef(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  const personMap = useMemo(
    () => Object.fromEntries(people.map((p) => [p.id, p])),
    [people]
  )

  const personToSeat = useMemo(() => {
    const map = {}
    Object.entries(assignments).forEach(([seatId, personId]) => {
      map[personId] = seatId
    })
    return map
  }, [assignments])

  const unassigned = useMemo(
    () => people.filter((p) => !personToSeat[p.id]),
    [people, personToSeat]
  )

  const violations = useMemo(
    () => checkViolations(assignments, seats, constraints, people),
    [assignments, seats, constraints, people]
  )

  const violatingSeatIds = useMemo(() => {
    const ids = new Set()
    violations.forEach((v) => {
      const seatA = personToSeat[v.personA]
      const seatB = personToSeat[v.personB]
      if (seatA) ids.add(seatA)
      if (seatB) ids.add(seatB)
    })
    return ids
  }, [violations, personToSeat])

  const handleToggleDisabled = (seatId) => {
    onDisabledChange((prev) => {
      const next = new Set(prev)
      if (next.has(seatId)) {
        next.delete(seatId)
      } else {
        next.add(seatId)
        // Remove assignment if seat becomes disabled
        onAssign((a) => {
          const na = { ...a }
          delete na[seatId]
          return na
        })
      }
      return next
    })
  }

  const handleDragStart = ({ active }) => {
    if (markingMode) return
    setActiveDrag(active.data.current)
  }

  const handleDragEnd = ({ active, over }) => {
    setActiveDrag(null)
    if (!over) return

    const { personId, fromSeatId } = active.data.current
    const toId = over.id

    if (toId === 'POOL') {
      onAssign((prev) => {
        const next = { ...prev }
        if (fromSeatId) delete next[fromSeatId]
        return next
      })
      return
    }

    if (disabledSeats.has(toId)) return

    onAssign((prev) => {
      const next = { ...prev }
      const existingInTarget = next[toId]
      if (fromSeatId) delete next[fromSeatId]
      if (existingInTarget && fromSeatId) next[fromSeatId] = existingInTarget
      next[toId] = personId
      return next
    })
  }

  const handleAutoAssign = () => {
    const result = autoAssign(people, seats, constraints, disabledSeats)
    onAssign(result)
  }

  const handleClear = () => onAssign({})

  const handleShuffle = () => {
    const entries = Object.entries(assignments)
    const personIds = entries.map(([, pid]) => pid).sort(() => Math.random() - 0.5)
    const next = {}
    entries.forEach(([seatId], i) => { next[seatId] = personIds[i] })
    onAssign(next)
  }

  const handleClearDisabled = () => onDisabledChange(new Set())

  const layoutName = layout?.name ?? '排位'

  const handleExportCSV = () => {
    exportCSV(assignments, seats, people, layoutName)
    setShowExportMenu(false)
  }

  const handleExportImage = async () => {
    if (!chartScrollRef.current) return
    setExporting(true)
    setShowExportMenu(false)
    try {
      await exportImage(chartScrollRef.current, layoutName)
    } finally {
      setExporting(false)
    }
  }

  const handlePrint = () => {
    printLayout(assignments, seats, people, layoutName)
    setShowExportMenu(false)
  }

  const seatProps = (seat) => ({
    person: assignments[seat.id] ? personMap[assignments[seat.id]] : null,
    isViolating: violatingSeatIds.has(seat.id),
    isDisabled: disabledSeats.has(seat.id),
    onToggleDisabled: handleToggleDisabled,
    activeDrag,
    markingMode,
  })

  const typeOf = layout?.type
  const assignedCount = Object.keys(assignments).length
  const disabledCount = disabledSeats.size

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="seating-chart">
        {/* Sidebar */}
        <aside className="chart-sidebar">
          <div className="sidebar-actions">
            <button className="btn btn-primary btn-full" onClick={handleAutoAssign}>
              自動排位
            </button>
            <button
              className="btn btn-secondary btn-full"
              onClick={handleShuffle}
              disabled={!assignedCount}
            >
              隨機洗牌
            </button>
            <button
              className="btn btn-ghost btn-full"
              onClick={handleClear}
              disabled={!assignedCount}
            >
              清除指派
            </button>
          </div>

          {/* Export */}
          <div className="export-section">
            <button
              className="btn btn-export btn-full"
              onClick={() => setShowExportMenu((v) => !v)}
              disabled={exporting || !assignedCount}
            >
              {exporting ? '匯出中...' : '📤 匯出'}
            </button>
            {showExportMenu && (
              <div className="export-menu">
                <button className="export-menu-item" onClick={handleExportCSV}>
                  📄 匯出 CSV（名冊）
                </button>
                <button className="export-menu-item" onClick={handleExportImage}>
                  🖼️ 匯出圖片（PNG）
                </button>
                <button className="export-menu-item" onClick={handlePrint}>
                  🖨️ 列印 / 匯出 PDF
                </button>
              </div>
            )}
          </div>

          {/* Marking mode toggle */}
          <div className="marking-section">
            <button
              className={`btn btn-full ${markingMode ? 'btn-marking-active' : 'btn-marking'}`}
              onClick={() => setMarkingMode((m) => !m)}
            >
              {markingMode ? '✕ 結束標記' : '🚫 標記不開放座位'}
            </button>
            {disabledCount > 0 && (
              <div className="disabled-info">
                <span>已標記 {disabledCount} 個不開放</span>
                <button className="btn-link" onClick={handleClearDisabled}>
                  全部取消
                </button>
              </div>
            )}
            {markingMode && (
              <div className="marking-hint">點擊空座位來標記 / 取消不開放</div>
            )}
          </div>

          <UnassignedPool people={unassigned} activeDrag={activeDrag} />

          {violations.length > 0 && (
            <div className="violations-box">
              <div className="violations-title">⚠️ 違反限制（{violations.length}）</div>
              {violations.map((v, i) => {
                const ct = CONSTRAINT_TYPES.find((t) => t.value === v.type)
                return (
                  <div key={i} className="violation-item" style={{ borderColor: ct?.color }}>
                    <span style={{ color: ct?.color }}>{ct?.icon}</span>
                    <span>{v.nameA} ＆ {v.nameB}</span>
                  </div>
                )
              })}
            </div>
          )}

          {violations.length === 0 && assignedCount > 0 && (
            <div className="all-good">✅ 所有限制都滿足！</div>
          )}
        </aside>

        {/* Main chart */}
        <div className="chart-area">
          <div className="chart-scroll" ref={chartScrollRef}>
            {typeOf === 'bus' && <BusLayout seats={seats} seatProps={seatProps} />}
            {typeOf === 'banquet' && <BanquetLayout seats={seats} seatProps={seatProps} />}
            {typeOf === 'room' && <RoomLayout seats={seats} seatProps={seatProps} />}
            {(typeOf === 'grid' || typeOf === 'custom') && (
              <GridLayout seats={seats} seatProps={seatProps} />
            )}
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeDrag ? (
          <div className="person-chip drag-ghost">
            {personMap[activeDrag.personId]?.name}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
