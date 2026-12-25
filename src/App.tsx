import { useEffect, useState } from 'react'
import { config } from './config'
import { about, entries, intro, skills } from './content'
import globe from './globe'

const groups = [...new Set(entries.map((e) => e.group))]
const steps: Partial<Record<string, number>> = Object.fromEntries([
  ...['j', 'l', 's', 'd', 'ArrowDown', 'ArrowRight'].map((k) => [k, 1]),
  ...['k', 'h', 'w', 'a', 'ArrowUp', 'ArrowLeft'].map((k) => [k, -1]),
])

export default function App() {
  const [hovered, setHovered] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)
  const active = hovered ?? pinned
  const entry = active === null ? null : entries[active]

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const about = () => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        setPinned(null)
        setHovered(null)
      }
      if (e.key === 'Escape') return about()
      if (e.ctrlKey || e.metaKey || e.altKey || document.documentElement.scrollHeight > innerHeight + 1) return
      const step = steps[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (!step) return
      e.preventDefault()
      const next = (((active ?? -1) + step + entries.length + 2) % (entries.length + 1)) - 1
      if (next < 0) return about()
      setPinned(next)
      setHovered(next)
      document.querySelectorAll<HTMLButtonElement>('.index button')[next].focus()
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [active])

  return (
    <div className="page">
      <header className="identity">
        <h1>
          <button
            type="button"
            onClick={() => {
              setPinned(null)
              setHovered(null)
            }}
          >
            {config.site.name.split(' ').map((w) => <span key={w}>{w}</span>)}
          </button>
        </h1>
        <p className="lede">{intro}</p>
        <ul className="links">
          {config.connect.map((c) => <li key={c.label}><a href={c.href}>{c.label}</a></li>)}
        </ul>
      </header>

      <div className="stage" aria-hidden="true">
        <canvas ref={globe} />
      </div>

      <section className="detail" aria-live="polite">
        <h2>{entry ? entry.name : 'About'}</h2>
        {entry && <p className="muted">{entry.meta}</p>}
        <p>{entry ? entry.body : about}</p>
      </section>

      <nav className="index" aria-label="Work and projects" onMouseLeave={() => setHovered(null)}>
        {groups.map((group) => (
          <div key={group}>
            <h2>{group}</h2>
            <ol>
              {entries.map((e, i) => e.group === group && (
                <li key={e.name}>
                  <button
                    type="button"
                    aria-pressed={pinned === i}
                    data-active={active === i || undefined}
                    onMouseEnter={() => setHovered(i)}
                    onFocus={() => setHovered(i)}
                    onBlur={() => setHovered(null)}
                    onClick={() => setPinned(pinned === i ? null : i)}
                  >
                    <span>{e.name}</span>
                    <span className="muted">{e.tag}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </nav>

      <dl className="toolbox">
        {skills.map((s) => (
          <div key={s.group}>
            <dt>{s.group}</dt>
            <dd>{s.items}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
