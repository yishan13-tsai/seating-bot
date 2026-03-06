import { useDraggable } from '@dnd-kit/core'

export default function DraggableChip({ personId, name, fromSeatId, isViolating, isDimmed }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `drag::${personId}::${fromSeatId ?? 'pool'}`,
    data: { personId, fromSeatId },
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={[
        'person-chip',
        isDragging ? 'dragging' : '',
        isViolating ? 'violating' : '',
        isDimmed ? 'dimmed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      title={name}
    >
      {name}
    </div>
  )
}
