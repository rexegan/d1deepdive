// Header search: type any D1 school or conference and jump to it. Schools
// open their team card (in the sport you're on, or any sport via the chips);
// conferences open that conference's standings.
import { useEffect, useMemo, useRef, useState } from 'react'
import { SPORTS, sportById } from '../api.js'
import { buildHash } from '../hooks.js'
import { loadSearchIndex, searchIndex } from '../search.js'
import { openTeam } from '../team.js'
import TeamLogo from './TeamLogo.jsx'

const SPORT_ORDER = SPORTS.map((s) => s.id)

function defaultSport(ids, current) {
  return ids.includes(current) ? current : ids[0]
}

export default function GlobalSearch({ currentSport }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(null)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef(null)
  const input = useRef(null)

  const load = () => {
    if (index) return
    setFailed(false)
    loadSearchIndex().then(setIndex, () => setFailed(true))
  }

  // "/" focuses the search from anywhere (unless you're typing elsewhere).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      input.current?.focus()
    }
    const onClick = (e) => !box.current?.contains(e.target) && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [])

  const results = useMemo(() => (index && query.trim() ? searchIndex(index, query) : null), [index, query])

  // One flat list of choices for the arrow keys.
  const items = useMemo(() => {
    if (!results) return []
    const schools = results.schools.map((s) => {
      const ids = SPORT_ORDER.filter((id) => s.teams[id])
      return { type: 'school', key: `s:${s.key}`, school: s, sports: ids, sport: defaultSport(ids, currentSport) }
    })
    const confs = results.conferences.map((c) => {
      const ids = c.sports.map((x) => x.sport)
      return { type: 'conf', key: `c:${c.label}`, conf: c, sports: ids, sport: defaultSport(ids, currentSport) }
    })
    return results.confFirst ? [...confs, ...schools] : [...schools, ...confs]
  }, [results, currentSport])

  useEffect(() => setActive(0), [query])

  const done = () => {
    setOpen(false)
    setQuery('')
    input.current?.blur()
  }

  const go = (item, sportId = item.sport) => {
    if (item.type === 'school') {
      const t = item.school.teams[sportId]
      openTeam(sportId, { id: t.id, name: t.name, fullName: t.fullName, logo: t.logo })
    } else {
      const c = item.conf.sports.find((x) => x.sport === sportId)
      window.location.hash = buildHash(sportId, 'standings', { g: c.id })
    }
    done()
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') return done()
    if (!items.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % items.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + items.length) % items.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(items[active] ?? items[0])
    }
  }

  const showPanel = open && query.trim()
  const schoolItems = items.filter((i) => i.type === 'school')
  const confItems = items.filter((i) => i.type === 'conf')

  const chips = (item) => (
    <span className="gs-chips">
      {item.sports.map((id) => {
        const s = sportById(id)
        return (
          <button
            key={id}
            type="button"
            className={`gs-chip${id === item.sport ? ' on' : ''}`}
            title={s.name}
            onClick={(e) => {
              e.stopPropagation()
              go(item, id)
            }}
          >
            <span className="gs-ic">{s.icon}</span> {s.short}
          </button>
        )
      })}
    </span>
  )

  const row = (item) => {
    const i = items.indexOf(item)
    const isSchool = item.type === 'school'
    const s = item.school
    return (
      <li
        key={item.key}
        id={`gs-${i}`}
        role="option"
        aria-selected={i === active}
        className={`gs-row${i === active ? ' active' : ''}`}
        onMouseEnter={() => setActive(i)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => go(item)}
      >
        {isSchool ? <TeamLogo src={s.logo} size={26} /> : <span className="gs-conf-mark">🏆</span>}
        <span className="gs-name">
          <strong>{isSchool ? s.name : item.conf.label}</strong>
          <span className="muted">
            {isSchool ? [s.nickname, s.conf?.label].filter(Boolean).join(' · ') : 'Conference standings'}
          </span>
          {chips(item)}
        </span>
      </li>
    )
  }

  return (
    <div className="gsearch" ref={box}>
      <input
        ref={input}
        className="search gs-input"
        type="search"
        placeholder="Search any school or conference"
        aria-label="Search any school or conference"
        role="combobox"
        aria-expanded={!!showPanel}
        aria-controls="gs-list"
        aria-activedescendant={showPanel && items.length ? `gs-${active}` : undefined}
        value={query}
        onFocus={() => {
          load()
          setOpen(true)
        }}
        onChange={(e) => {
          load()
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
      />
      {showPanel && (
        <div className="gs-panel">
          {!index && !failed && <p className="muted gs-msg">Loading every D1 team…</p>}
          {failed && (
            <p className="muted gs-msg">
              Couldn't load the team list.{' '}
              <button className="team-link" onClick={load}>
                Try again
              </button>
            </p>
          )}
          {index && !items.length && <p className="muted gs-msg">No school or conference matches “{query.trim()}”.</p>}
          <ul id="gs-list" role="listbox" aria-label="Search results">
            {(results?.confFirst ? ['conf', 'school'] : ['school', 'conf']).map((type) => {
              const list = type === 'school' ? schoolItems : confItems
              return list.length ? [<li key={type} className="gs-head">{type === 'school' ? 'Schools' : 'Conferences'}</li>, ...list.map(row)] : null
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
