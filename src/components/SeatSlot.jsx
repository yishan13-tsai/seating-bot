import { useDroppable } from '@dnd-kit/core'
import DraggableChip from './DraggableChip'

export default function SeatSlot({ seat, person, isViolating, isDisabled, onToggleDisabled, activeDrag, markingMode }) {
  const { setNodeRef, isOver } = useDroppable({
    id: seat.id,
    disabled: isDisabled,
  })

  const canDrop = activeDrag !== null && !isDisabled
  const showOver = isOver && canDrop

  const handleClick = () => {
    if (markingMode && !person) {
      onToggleDisabled?.(seat.id)
    }
  }

  return (
    <div
      ref={setNodeRef}
      className={[
        'seat-slot',
        person ? 'occupied' : 'empty',
        isDisabled ? 'disabled' : '',
        showOver ? 'drag-over' : '',
        isViolating ? 'seat-violation' : '',
        canDrop && !person ? 'droppable-hint' : '',
        markingMode && !person ? 'marking-mode' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={handleClick}
      title={isDisabled ? '不開放（點擊取消）' : markingMode && !person ? '點擊標記為不開放' : undefined}
    >
      <span className="seat-label-text">{seat.label}</span>
      {isDisabled && <span className="seat-disabled-icon">✕</span>}
      {!isDisabled && person && (
        <DraggableChip
          personId={person.id}
          name={person.name}
          fromSeatId={seat.id}
          isViolating={isViolating}
        />
      )}
    </div>
  )
}
