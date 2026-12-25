import { config } from './config'

export const visits = fetch('/api/visits', { method: 'POST' }).then((r): Promise<Record<string, number>> => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
export const earth = import('virtual:earth')
export const progress = { value: 0 }

const assets = [earth, visits, ...['400 1em "Hanken Grotesk"', '600 1em "Hanken Grotesk"', '800 1em "Rethink Sans"'].map((font) => document.fonts.load(font))]
for (const asset of assets) Promise.allSettled([asset]).then(() => { progress.value = Math.min(1, progress.value + 1 / assets.length) })
export const ready = Promise.race([Promise.allSettled(assets), new Promise((resolve) => setTimeout(resolve, config.patience))]).then(() => { progress.value = 1 })
