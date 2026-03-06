import { useState, useRef, useEffect } from 'react'

export default function SearchableSelect({ value, onChange, options, placeholder = '搜尋...' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const containerRef = useRef(null)

  const selected = options.find((o) => o.value === value)

  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.toLowerCase())
  )

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleOpen = () => {
    setOpen(true)
    setQuery('')
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  const handleSelect = (opt) => {
    onChange(opt.value)
    setOpen(false)
    setQuery('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false)
      setQuery('')
    }
    if (e.key === 'Enter' && filtered.length > 0) {
      handleSelect(filtered[0])
    }
  }

  return (
    <div className="searchable-select" ref={containerRef}>
      <button
        type="button"
        className={`ss-trigger ${open ? 'open' : ''} ${value ? 'has-value' : ''}`}
        onClick={handleOpen}
      >
        <span className="ss-value">{selected ? selected.label : <span className="ss-placeholder">{placeholder}</span>}</span>
        <span className="ss-arrow">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="ss-dropdown">
          <div className="ss-search-wrap">
            <input
              ref={inputRef}
              className="ss-search"
              type="text"
              placeholder="輸入名字搜尋..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          <ul className="ss-list">
            {filtered.length === 0 ? (
              <li className="ss-empty">找不到符合的人</li>
            ) : (
              filtered.map((opt) => (
                <li
                  key={opt.value}
                  className={`ss-option ${opt.value === value ? 'selected' : ''}`}
                  onMouseDown={() => handleSelect(opt)}
                >
                  {opt.label}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
