import { useState } from 'react'
import Dither from './Dither'
import { config } from './config'
import { about, experience, intro, projects, skills } from './content'

const sections = ['About', 'Work', 'Projects', 'Contact']
const year = new Date().getFullYear()
const { min, max, start } = config.dither.levels
const [email, ...profiles] = config.connect

export default function App() {
  const [levels, setLevels] = useState<number>(start)
  const [dither, setDither] = useState(true)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Dither levels={levels} dither={dither} playing={playing} />

      <header className="nav container">
        <div className="strip">
          <a className="wordmark" href="#top">{config.site.name}</a>
          <nav aria-label="Sections">
            {sections.map((s) => <a key={s} href={`#${s.toLowerCase()}`}>{s}</a>)}
          </nav>
        </div>
      </header>

      <main id="main" className="container">
        <section id="top" className="hero">
          <div className="panel hero-copy">
            <h1>{config.site.name.split(' ').map((w) => <span key={w}>{w}</span>)}</h1>
            <div className="hero-foot">
              <p className="lede">{intro}</p>
              <div className="actions">
                <a className="btn" href={email.href}>Email me</a>
                <a className="btn btn--quiet" href={profiles[0].href}>{profiles[0].label}</a>
              </div>
            </div>
          </div>

          <fieldset className="panel tuner">
            <legend>The background, quantized</legend>
            <label className="levels">
              <span>Levels</span>
              <output className="figure">{levels}</output>
              <input type="range" min={min} max={max} step={1} value={levels} onChange={(e) => setLevels(Number(e.target.value))} />
            </label>
            <div className="toggles">
              <button type="button" className="btn btn--quiet btn--small" aria-pressed={dither} onClick={() => setDither(!dither)}>Ordered dither</button>
              <button type="button" className="btn btn--quiet btn--small" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
            </div>
            <p className="caption">An 8×8 Bayer matrix picks between neighbouring levels.</p>
          </fieldset>
        </section>

        <section id="about" className="panel split">
          <div className="split-head">
            <h2>About</h2>
            <p className="statement">{about}</p>
          </div>
          <ol id="work" className="rows" aria-label="Work">
            {experience.map((job) => (
              <li key={job.org}>
                <h3>{job.org}</h3>
                <p className="muted">{job.role}, {job.when}</p>
                <p>{job.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects" className="projects">
          <h2 className="panel projects-head">Six things I’ve built</h2>
          <div className="project-list">
            {projects.map((p) => (
              <article key={p.name} className="project">
                <div className="window" aria-hidden="true" />
                <div className="panel project-body">
                  <h3>{p.name}</h3>
                  <p>{p.body}</p>
                  <p className="muted">{p.stack.join(', ')}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel split toolbox">
          <h2>Toolbox</h2>
          <dl className="rows">
            {skills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="contact" className="panel contact">
          <h2>Contact</h2>
          <a className="contact-mail" href={email.href}>{email.href.replace('mailto:', '')}</a>
          <ul>
            {profiles.map((c) => <li key={c.label}><a href={c.href}>{c.label}</a></li>)}
          </ul>
          <p className="contact-foot">© {year} {config.site.name}</p>
        </section>
      </main>
    </>
  )
}
