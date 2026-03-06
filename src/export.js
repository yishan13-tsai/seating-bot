import html2canvas from 'html2canvas'

// ---- CSV export ----
export function exportCSV(assignments, seats, people, layoutName) {
  const seatMap = Object.fromEntries(seats.map((s) => [s.id, s]))
  const personMap = Object.fromEntries(people.map((p) => [p.id, p]))

  // Build rows for assigned people
  const rows = []
  people.forEach((person) => {
    const seatId = Object.keys(assignments).find((sid) => assignments[sid] === person.id)
    if (!seatId) {
      rows.push({ name: person.name, seat: '未分配', area: '' })
      return
    }
    const seat = seatMap[seatId]
    if (!seat) return
    let area = ''
    if (seat.type === 'banquet') area = seat.tableLabel ?? ''
    else if (seat.type === 'room') area = seat.roomLabel ?? ''
    else if (seat.type === 'bus') area = `第 ${seat.row} 排`
    else if (seat.type === 'grid') area = `第 ${seat.row} 行`
    rows.push({ name: person.name, seat: seat.label, area })
  })

  // CSV header depends on layout type
  const firstSeat = seats[0]
  let header = '姓名,座位'
  if (firstSeat?.type === 'banquet') header = '姓名,座位,桌次'
  else if (firstSeat?.type === 'room') header = '姓名,床位,房間'
  else if (firstSeat?.type === 'bus') header = '姓名,座位,排數'
  else if (firstSeat?.type === 'grid') header = '姓名,座位,行'

  const csvLines = [
    header,
    ...rows.map((r) => `${r.name},${r.seat},${r.area}`),
  ]

  const bom = '\uFEFF' // UTF-8 BOM for Excel compatibility
  const csvContent = bom + csvLines.join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  downloadBlob(blob, `排位結果_${layoutName}_${dateStr()}.csv`)
}

// ---- Image export ----
export async function exportImage(element, layoutName) {
  const canvas = await html2canvas(element, {
    backgroundColor: '#F0F2F8',
    scale: 2,
    useCORS: true,
    logging: false,
  })
  canvas.toBlob((blob) => {
    downloadBlob(blob, `排位圖_${layoutName}_${dateStr()}.png`)
  })
}

// ---- Print ----
export function printLayout(assignments, seats, people, layoutName) {
  const seatMap = Object.fromEntries(seats.map((s) => [s.id, s]))
  const personMap = Object.fromEntries(people.map((p) => [p.id, p]))
  const assignmentLookup = {}
  Object.entries(assignments).forEach(([seatId, personId]) => {
    assignmentLookup[seatId] = personMap[personId]?.name ?? ''
  })

  let bodyHTML = ''
  const type = seats[0]?.type

  if (type === 'banquet') {
    const tables = [...new Set(seats.map((s) => s.table))].sort((a, b) => a - b)
    bodyHTML = tables.map((t) => {
      const tableSeats = seats.filter((s) => s.table === t)
      const rows = tableSeats.map(
        (s) => `<tr><td>${s.label}</td><td>${assignmentLookup[s.id] ?? '—'}</td></tr>`
      ).join('')
      return `<div class="table-section">
        <h3>${tableSeats[0]?.tableLabel ?? `第${t}桌`}</h3>
        <table><tr><th>位置</th><th>姓名</th></tr>${rows}</table>
      </div>`
    }).join('')
  } else if (type === 'room') {
    const rooms = [...new Set(seats.map((s) => s.room))].sort((a, b) => a - b)
    bodyHTML = rooms.map((r) => {
      const roomSeats = seats.filter((s) => s.room === r)
      const rows = roomSeats.map(
        (s) => `<tr><td>${s.label}</td><td>${assignmentLookup[s.id] ?? '—'}</td></tr>`
      ).join('')
      return `<div class="table-section">
        <h3>${roomSeats[0]?.roomLabel ?? `房間${r}`}</h3>
        <table><tr><th>床位</th><th>姓名</th></tr>${rows}</table>
      </div>`
    }).join('')
  } else {
    // bus or grid: show as list
    const assigned = people
      .map((p) => {
        const seatId = Object.keys(assignments).find((sid) => assignments[sid] === p.id)
        const seat = seatId ? seatMap[seatId] : null
        return { name: p.name, seat: seat?.label ?? '未分配', area: seat ? (type === 'bus' ? `第 ${seat.row} 排` : `第 ${seat.row} 行`) : '' }
      })
      .sort((a, b) => a.seat.localeCompare(b.seat, 'zh-TW'))
    const rows = assigned.map(
      (r) => `<tr><td>${r.name}</td><td>${r.seat}</td><td>${r.area}</td></tr>`
    ).join('')
    const label = type === 'bus' ? '排數' : '行'
    bodyHTML = `<div class="table-section">
      <table><tr><th>姓名</th><th>座位</th><th>${label}</th></tr>${rows}</table>
    </div>`
  }

  const win = window.open('', '_blank')
  win.document.write(`<!DOCTYPE html>
<html lang="zh-TW">
<head>
<meta charset="UTF-8">
<title>排位結果 - ${layoutName}</title>
<style>
  body { font-family: 'PingFang TC','Microsoft JhengHei',sans-serif; padding: 24px; color: #1E293B; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .meta { color: #64748B; font-size: 13px; margin-bottom: 24px; }
  .sections { display: flex; flex-wrap: wrap; gap: 20px; }
  .table-section { break-inside: avoid; }
  h3 { font-size: 15px; margin-bottom: 6px; color: #4F46E5; border-bottom: 2px solid #E0E7FF; padding-bottom: 4px; }
  table { border-collapse: collapse; width: 100%; min-width: 160px; }
  th { background: #F1F5F9; padding: 6px 10px; font-size: 12px; text-align: left; border: 1px solid #E2E8F0; }
  td { padding: 5px 10px; font-size: 13px; border: 1px solid #E2E8F0; }
  tr:nth-child(even) td { background: #F8FAFC; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
<h1>🪑 排位結果 — ${layoutName}</h1>
<div class="meta">共 ${people.length} 人・${new Date().toLocaleDateString('zh-TW')}</div>
<div class="sections">${bodyHTML}</div>
<script>window.onload = () => window.print()</script>
</body>
</html>`)
  win.document.close()
}

// ---- helpers ----
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function dateStr() {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}
