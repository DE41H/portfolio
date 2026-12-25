import { config } from './config'

const load = <T>(path: string, method: string) => fetch(path, { method }).then((r): Promise<T> => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))

export const visits = load<Record<string, number>>('/api/visits', 'POST')
export const commits = load<number[]>('/api/commits', 'GET')
export const earth = import('virtual:earth')
export const progress = { value: 0 }

const assets = [earth, ...['400 1em "Hanken Grotesk"', '600 1em "Hanken Grotesk"', '800 1em "Rethink Sans"'].map((font) => document.fonts.load(font))]
for (const asset of assets) Promise.allSettled([asset]).then(() => { progress.value = Math.min(1, progress.value + 1 / assets.length) })
export const ready = Promise.race([Promise.allSettled(assets), new Promise((resolve) => setTimeout(resolve, config.patience))]).then(() => { progress.value = 1 })
