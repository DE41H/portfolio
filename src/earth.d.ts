declare module 'virtual:earth' {
  export const coasts: number[][]
  export const borders: number[][]
  export const islets: number[][]
  export const spots: Partial<Record<string, number[]>>
}
