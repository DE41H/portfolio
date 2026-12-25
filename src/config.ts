const github = 'DE41H'

export const config = {
  github,
  site: {
    name: 'Sreyash Satpathy',
    url: 'https://www.sreyash.duckdns.org',
    description: 'Sreyash Satpathy: backend and AI engineer, EEE student at BITS Pilani.',
  },
  connect: [
    { label: 'Email', href: 'mailto:sreyashs.007@gmail.com' },
    { label: 'GitHub', href: `https://github.com/${github}` },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/sreyash-satpathy' },
  ],
  patience: 4000,
  globe: {
    spin: 0.1,
    draw: 0.9,
    fade: 0.6,
    tilt: 23.4,
    days: 30,
  },
} as const
