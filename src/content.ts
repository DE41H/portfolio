export const intro = 'Backend and AI engineer building real-time systems and on-device ML.'

export const about = 'Electrical and Electronics Engineering at BITS Pilani since 2025, from Bengaluru. Core backend dev for the Students’ Union Tech Team and Coding Club, most recently an AI engineering intern.'

const work = [
  { name: 'Ren AI', role: 'AI Engineer intern', when: 'Jul to Sep 2026', body: 'Shipped core features in a large TypeScript codebase and built the Linear integration for the AI bot: WebSockets, webhooks, chat memory and context persistence.' },
  { name: 'BITS Pilani', role: 'Core backend dev', when: '2025 to now', body: 'Ran the BOSM fest app and SU payments app, and built a real-time 1v1 coding arena for 500+ players with async cheat detection.' },
]

const projects = [
  { name: 'Wikispot', stack: ['Django', 'SQLite', 'Docker'], body: 'Six degrees of Wikipedia. Bidirectional BFS over a multi-million-node link graph finds the shortest chain between two articles in real time.' },
  { name: 'Rito', stack: ['Flutter', 'TFLite'], body: 'Offline-first period tracker with encrypted storage, cycle prediction from a Bayesian network and Kalman filter, and on-device natural language logging.' },
  { name: 'GitLore', stack: ['Django', 'PostgreSQL', 'Caddy'], body: 'AI storytelling with version control: stories are chapter trees you fork, commit and star, with canon lineage checked in the database.' },
  { name: 'Iris', stack: ['Python', 'Svelte'], body: 'Ask inboxes questions, get JSON back. Every new mail is answered without the email ever being shared with the developer.' },
  { name: 'Tiramisu', stack: ['Svelte', 'PocketBase'], body: 'Your BITS Pilani week, filled in from your inbox. Classes, exams, deadlines and talks land on your timetable by themselves.' },
  { name: 'Overtoned', stack: ['TypeScript', 'Devvit'], body: 'A daily rhythm battle for Reddit: three fighters on a 3×3 grid dodge a vinyl record that attacks to the beat of the day’s song.' },
]

export const entries = [
  ...work.map((w) => ({ group: 'Work', name: w.name, tag: w.when, meta: `${w.role}, ${w.when}`, body: w.body })),
  ...projects.map((p) => ({ group: 'Projects', name: p.name, tag: p.stack[0], meta: p.stack.join(', '), body: p.body })),
]

export const skills = [
  { group: 'Languages', items: 'Python, Go, Java, C/C++, TypeScript, Dart, Bash' },
  { group: 'Frameworks', items: 'Django, FastAPI, Gin, Flutter, Svelte' },
  { group: 'Infra', items: 'Git, Docker, Podman, Google Cloud, Linux' },
]
