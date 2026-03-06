export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

export const LAYOUT_TEMPLATES = [
  {
    id: 'bus',
    name: '遊覽車',
    icon: '🚌',
    type: 'bus',
    description: '2+2 排列，左右各兩座位，中間有走道',
    config: { rows: 10 },
  },
  {
    id: 'banquet',
    name: '辦桌',
    icon: '🍽️',
    type: 'banquet',
    description: '圓桌宴席，每桌數位賓客',
    config: { tables: 8, seatsPerTable: 10 },
  },
  {
    id: 'classroom',
    name: '教室',
    icon: '🏫',
    type: 'grid',
    description: '排排坐，面向前方',
    config: { rows: 6, cols: 5 },
  },
  {
    id: 'theater',
    name: '劇場',
    icon: '🎭',
    type: 'grid',
    description: '大型劇場排列式座位',
    config: { rows: 10, cols: 8 },
  },
  {
    id: 'room',
    name: '房間',
    icon: '🏨',
    type: 'room',
    description: '分配房間，每間房設定人數上限',
    config: { rooms: 6, capacityPerRoom: 4 },
  },
  {
    id: 'custom',
    name: '自訂',
    icon: '⚙️',
    type: 'custom',
    description: '自行設定行列數',
    config: { rows: 5, cols: 6 },
  },
]

export function generateSeats(layout) {
  if (!layout) return []
  const { type, config } = layout
  if (type === 'bus') return generateBusSeats(config)
  if (type === 'banquet') return generateBanquetSeats(config)
  if (type === 'room') return generateRoomSeats(config)
  if (type === 'grid' || type === 'custom') return generateGridSeats(config)
  return []
}

function generateBusSeats({ rows = 10 }) {
  const seats = []
  const cols = ['A', 'B', 'C', 'D']
  for (let r = 1; r <= rows; r++) {
    cols.forEach((col, i) => {
      seats.push({
        id: `${r}${col}`,
        label: `${r}${col}`,
        row: r,
        col: i,
        side: i < 2 ? 'left' : 'right',
        type: 'bus',
      })
    })
  }
  return seats
}

function generateBanquetSeats({ tables = 8, seatsPerTable = 10 }) {
  const seats = []
  for (let t = 1; t <= tables; t++) {
    for (let s = 1; s <= seatsPerTable; s++) {
      seats.push({
        id: `T${t}S${s}`,
        label: `${s}`,
        table: t,
        tableLabel: `第 ${t} 桌`,
        seatNum: s - 1,
        totalSeats: seatsPerTable,
        type: 'banquet',
      })
    }
  }
  return seats
}

function generateRoomSeats({ rooms = 6, capacityPerRoom = 4, roomList }) {
  const seats = []
  // Use roomList (per-room config) if available, else fallback to uniform config
  if (roomList && roomList.length > 0) {
    roomList.forEach((room, ri) => {
      for (let s = 1; s <= room.capacity; s++) {
        seats.push({
          id: `Room${ri + 1}Slot${s}`,
          label: `床位 ${s}`,
          room: ri + 1,
          roomLabel: room.name || `房間 ${ri + 1}`,
          slotNum: s,
          type: 'room',
        })
      }
    })
  } else {
    for (let r = 1; r <= rooms; r++) {
      for (let s = 1; s <= capacityPerRoom; s++) {
        seats.push({
          id: `Room${r}Slot${s}`,
          label: `床位 ${s}`,
          room: r,
          roomLabel: `房間 ${r}`,
          slotNum: s,
          type: 'room',
        })
      }
    }
  }
  return seats
}

function generateGridSeats({ rows = 5, cols = 6 }) {
  const seats = []
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      seats.push({
        id: `R${r}C${c}`,
        label: `${r}-${c}`,
        row: r,
        col: c,
        type: 'grid',
      })
    }
  }
  return seats
}

export function areNeighbors(seat1, seat2) {
  if (!seat1 || !seat2 || seat1.id === seat2.id) return false

  if (seat1.type === 'banquet') {
    return seat1.table === seat2.table
  }

  if (seat1.type === 'room') {
    return seat1.room === seat2.room
  }

  if (seat1.type === 'bus') {
    if (seat1.row === seat2.row) {
      // A-B pair or C-D pair
      return (
        (seat1.col === 0 && seat2.col === 1) ||
        (seat1.col === 1 && seat2.col === 0) ||
        (seat1.col === 2 && seat2.col === 3) ||
        (seat1.col === 3 && seat2.col === 2)
      )
    }
    return Math.abs(seat1.row - seat2.row) === 1 && seat1.col === seat2.col
  }

  // grid
  return (
    (Math.abs(seat1.row - seat2.row) === 1 && seat1.col === seat2.col) ||
    (seat1.row === seat2.row && Math.abs(seat1.col - seat2.col) === 1)
  )
}

export const CONSTRAINT_TYPES = [
  { value: 'apart', label: '不想坐在一起', icon: '🚫', color: '#EF4444' },
  { value: 'together', label: '想坐在一起', icon: '🤝', color: '#10B981' },
]

export function checkViolations(assignments, seats, constraints, people) {
  if (!assignments || !seats.length || !constraints.length) return []
  const seatMap = Object.fromEntries(seats.map((s) => [s.id, s]))
  const personToSeat = {}
  Object.entries(assignments).forEach(([seatId, personId]) => {
    personToSeat[personId] = seatId
  })
  const personMap = Object.fromEntries(people.map((p) => [p.id, p]))
  const violations = []

  constraints.forEach((c, idx) => {
    const seatAId = personToSeat[c.personA]
    const seatBId = personToSeat[c.personB]
    if (!seatAId || !seatBId) return

    const seatA = seatMap[seatAId]
    const seatB = seatMap[seatBId]
    const neighbors = areNeighbors(seatA, seatB)

    const nameA = personMap[c.personA]?.name ?? '?'
    const nameB = personMap[c.personB]?.name ?? '?'

    if (c.type === 'apart' && neighbors) {
      violations.push({ id: idx, nameA, nameB, type: 'apart', personA: c.personA, personB: c.personB })
    }
    if (c.type === 'together' && !neighbors) {
      violations.push({ id: idx, nameA, nameB, type: 'together', personA: c.personA, personB: c.personB })
    }
  })

  return violations
}

export function autoAssign(people, seats, constraints, disabledSeats = new Set()) {
  if (!people.length || !seats.length) return {}
  // Only use seats that are not disabled
  const available = seats.filter((s) => !disabledSeats.has(s.id)).slice(0, people.length)
  if (!available.length) return {}

  let best = null
  let bestCount = Infinity

  for (let i = 0; i < 3000; i++) {
    const shuffled = [...people].sort(() => Math.random() - 0.5)
    const assignment = {}
    shuffled.forEach((p, idx) => {
      if (available[idx]) assignment[available[idx].id] = p.id
    })
    const v = checkViolations(assignment, seats, constraints, people)
    if (v.length === 0) return assignment
    if (v.length < bestCount) {
      bestCount = v.length
      best = assignment
    }
  }
  return best ?? {}
}
