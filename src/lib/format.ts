export const fmt = (n: number) =>
  '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fmt0 = (n: number) => '$' + Math.round(Number(n) || 0).toLocaleString('en-US')
export const fmtC = (n: number) => {
  n = Number(n) || 0
  return n % 1 === 0 ? fmt0(n) : fmt(n)
}
export const fmtK = (n: number) => {
  n = Number(n) || 0
  const a = Math.abs(n)
  if (a >= 1e6) return '$' + (n / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M'
  if (a >= 1e3) return '$' + Math.round(n / 1e3) + 'K'
  return '$' + Math.round(n)
}
export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)
export const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const nuevoId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
export const hoy = new Date()
export const fechaHoy = () => new Date().toISOString().slice(0, 10)
/** Fecha sugerida para un comprobante del mes indicado. */
export const fechaMes = (anio: number, m: number) =>
  anio + '-' + String(m).padStart(2, '0') + '-' + String(Math.min(hoy.getDate(), 28)).padStart(2, '0')
export const clon = <T,>(o: T): T => JSON.parse(JSON.stringify(o))
