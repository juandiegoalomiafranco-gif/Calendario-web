/**
 * El recorrido, dibujado solo con su forma. Sin mapa de fondo a propósito: pedir las teselas
 * a un servicio externo le contaría a ese servicio por dónde corre.
 */
export function RutaMapa({ ruta }: { ruta: [number, number][] }) {
  const lats = ruta.map((p) => p[0])
  const lons = ruta.map((p) => p[1])
  const [latMin, latMax, lonMin, lonMax] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)]
  // Un grado de longitud se encoge al alejarse del ecuador: sin esto la forma sale estirada.
  const k = Math.cos((((latMin + latMax) / 2) * Math.PI) / 180)
  const [w, h] = [(lonMax - lonMin) * k || 1e-6, latMax - latMin || 1e-6]
  const [W, H, M] = [340, 150, 20]
  const e = Math.min((W - M * 2) / w, (H - M * 2) / h)
  const x = (lon: number) => W / 2 + ((lon - (lonMin + lonMax) / 2) * k) * e
  const y = (lat: number) => H / 2 - (lat - (latMin + latMax) / 2) * e
  const puntos = ruta.map(([la, lo]) => `${x(lo).toFixed(1)},${y(la).toFixed(1)}`).join(' ')
  const [ini, fin] = [ruta[0], ruta[ruta.length - 1]]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full rounded-2xl bg-surface-2" role="img" aria-label="Forma del recorrido">
      <polyline points={puntos} fill="none" stroke="rgb(var(--brand) / 0.45)" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={puntos} fill="none" stroke="rgb(var(--brand-trazo))" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(ini[1])} cy={y(ini[0])} r={5} fill="rgb(var(--surface))" stroke="rgb(var(--text))" strokeWidth={2.5} />
      <circle cx={x(fin[1])} cy={y(fin[0])} r={5} fill="rgb(var(--text))" stroke="rgb(var(--surface))" strokeWidth={2} />
    </svg>
  )
}
