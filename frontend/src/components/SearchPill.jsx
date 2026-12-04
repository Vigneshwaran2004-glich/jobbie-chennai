import { useId, useMemo, useState } from 'react'
import { LocateFixed, MapPin, Search } from 'lucide-react'
import { searchAreas } from '../data/chennaiAreas.js'
import { geocodePlace } from '../lib/geo.js'

export default function SearchPill({ onPlace, onLocate, locating }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const listId = useId()

  const suggestions = useMemo(() => searchAreas(query), [query])

  function choose(area) {
    setQuery(area.name)
    setOpen(false)
    setActive(-1)
    setError('')
    onPlace({ lat: area.lat, lng: area.lng, label: area.name })
  }

  async function handleSubmit() {
    if (suggestions.length > 0) {
      choose(suggestions[active >= 0 ? active : 0])
      return
    }
    if (!query.trim()) return

    setSearching(true)
    setError('')
    try {
      const place = await geocodePlace(query)
      if (place) {
        setOpen(false)
        onPlace(place)
      } else {
        setError('We could not find that place. Try a nearby area.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSearching(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleSubmit()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, -1))
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    }
  }

  return (
    <div className="search-pill" role="search">
      <Search size={20} aria-hidden="true" />
      <input
        className="search-input"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
          setActive(-1)
          setError('')
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={handleKeyDown}
        placeholder="Search an area in Chennai"
        aria-label="Search an area in Chennai"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
      />
      <button
        type="button"
        className="search-locate"
        onClick={onLocate}
        disabled={locating}
        aria-label="Use my location"
      >
        <LocateFixed size={20} aria-hidden="true" />
      </button>
      <button type="button" className="search-go" onClick={handleSubmit} disabled={searching}>
        {searching ? 'Searching…' : 'Search'}
      </button>

      {open && suggestions.length > 0 && (
        <ul className="suggestions" id={listId} role="listbox">
          {suggestions.map((area, index) => (
            <li key={area.name} role="option" aria-selected={index === active}>
              <button
                type="button"
                className={index === active ? 'suggestion is-active' : 'suggestion'}
                onMouseDown={(event) => {
                  event.preventDefault()
                  choose(area)
                }}
              >
                <MapPin size={18} aria-hidden="true" />
                {area.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="search-error" role="alert">{error}</p>}
    </div>
  )
}