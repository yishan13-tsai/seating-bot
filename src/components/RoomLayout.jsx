import SeatSlot from './SeatSlot'

export default function RoomLayout({ seats, seatProps }) {
  const rooms = [...new Set(seats.map((s) => s.room))].sort((a, b) => a - b)

  return (
    <div className="room-layout">
      {rooms.map((r) => {
        const roomSeats = seats.filter((s) => s.room === r).sort((a, b) => a.slotNum - b.slotNum)
        const occupied = roomSeats.filter((s) => seatProps(s).person).length
        const disabled = roomSeats.filter((s) => seatProps(s).isDisabled).length
        const available = roomSeats.length - disabled

        return (
          <div key={r} className="room-card">
            <div className="room-card-header">
              <span className="room-card-title">🚪 {roomSeats[0]?.roomLabel ?? `房間 ${r}`}</span>
              <span className="room-card-info">
                {occupied} / {available} 人
              </span>
            </div>
            <div className="room-slots">
              {roomSeats.map((s) => (
                <SeatSlot key={s.id} seat={s} {...seatProps(s)} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
