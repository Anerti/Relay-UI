import { Link } from 'react-router'
import type { S } from '../pages/dashboardData'
import { LAND, LAND_CELL, LAND_TOP } from './worldLand'

const W = LAND[0].length
const H = LAND.length
const DOTS = LAND.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [`M${x + 0.5} ${y + 0.5}h0`] : []))).join('')
const KM_PER_DEGREE = 111

const at = (lat: number, lon: number) => ({ x: (lon + 180) / LAND_CELL, y: (LAND_TOP - lat) / LAND_CELL })

export default function WorldMap({ hosts, current, hostPath }: { hosts: S['HostDetails'][]; current: string; hostPath: (id: string) => string }) {
  const placed = hosts.filter((h) => h.latitude != null && h.longitude != null)
  const unplaced = hosts.length - placed.length
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Where your account was used">
        <path d={DOTS} stroke="var(--color-stone-600)" strokeWidth={0.45} strokeLinecap="round" />
        {placed.map((h) => {
          const { x, y } = at(h.latitude!, h.longitude!)
          const color = h.id === current ? 'var(--color-gold)' : h.status === 'banned' ? 'var(--color-red-400)' : 'var(--color-teal-400)'
          const r = (h.accuracyRadius ?? 0) / KM_PER_DEGREE / LAND_CELL
          const where = [h.city, h.country].filter(Boolean).join(', ') || 'unknown location'
          return (
            <Link key={h.id} to={hostPath(h.id)} aria-label={`${h.ipAddress}, ${where}`} className="group outline-none">
              <title>{`${h.ipAddress} · ${where}`}</title>
              {r > 1 && <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.08} stroke={color} strokeOpacity={0.35} strokeWidth={0.15} />}
              {h.id === current && (
                <circle cx={x} cy={y} r={1.8} fill="none" stroke={color} strokeWidth={0.3} className="origin-center [transform-box:fill-box] motion-safe:animate-ping" />
              )}
              <circle cx={x} cy={y} r={1.3} fill={color} stroke="var(--color-stone-950)" strokeWidth={0.3} className="transition-[r] group-hover:[r:1.8] group-focus-visible:[r:1.8]" />
            </Link>
          )
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-500">
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-gold" /> this device
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-teal-400" /> trusted
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-red-400" /> banned
        </span>
        {unplaced > 0 && <span>{unplaced} without a known location</span>}
      </figcaption>
    </figure>
  )
}
