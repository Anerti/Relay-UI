import { useEffect, useRef, type RefObject } from 'react'
import statueUrl from '../assets/athena.webp'

const CELL = 3
const GRID = 18
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const REPEL = 70
const LAMP = 170

const TONES = ['87 83 78', '231 229 228', '184 144 46']
const FLOOR = '120 113 108'
const NIGHT = 0
const MARBLE = 1
const GOLD = 2

type Dot = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; tone: number }
type Tile = { x: number; y: number; a: number; age: number; life: number }
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; tone: number }

const lumOf = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b) / 255
const isGold = (r: number, b: number) => r - b > 45 && r > 110

function toneOf(r: number, g: number, b: number, threshold: number, lo: number, hi: number): number {
  const lum = lumOf(r, g, b)
  if (isGold(r, b)) return lum * 24 > threshold ? GOLD : -1
  if (lum < 0.3) return threshold < 3 + lum * 12 ? NIGHT : -1
  const t = Math.min(1, Math.max(0, (lum - lo) / (hi - lo)))
  return t * 16 > threshold ? MARBLE : -1
}

export default function StatueField({ slot, text }: Record<'slot' | 'text', RefObject<HTMLElement | null>>) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -1e4, y: -1e4 }
    let dots: Dot[] = []
    let edge: Dot[] = []
    let tiles: Tile[] = []
    let tileCap = 0
    let statueBox = { x0: 0, y0: 0, x1: 0, y1: 0, cx: 0, cy: 0, reach: 1 }
    let textBox = { x0: 0, y0: 0, x1: 0, y1: 0 }
    let sparks: Spark[] = []
    let mouse = false
    let w = 0
    let h = 0
    let frame = 0
    let alive = true

    const img = new Image()
    img.src = statueUrl

    function layout() {
      const dpr = devicePixelRatio || 1
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const c = canvas.getBoundingClientRect()
      const s = slot.current!.getBoundingClientRect()
      const figH = Math.min(s.height, (s.width * img.height) / img.width)
      const rows = Math.floor(figH / CELL)
      const cols = Math.round((rows * img.width) / img.height)
      const cx = s.left - c.left + s.width / 2
      const cy = s.top - c.top + s.height / 2
      const ox = cx - (cols * CELL) / 2
      const oy = cy - (rows * CELL) / 2

      const off = document.createElement('canvas')
      off.width = cols
      off.height = rows
      const octx = off.getContext('2d', { willReadFrequently: true })!
      octx.drawImage(img, 0, 0, cols, rows)
      const px = octx.getImageData(0, 0, cols, rows).data

      const marble: number[] = []
      for (let i = 0; i < px.length; i += 4) {
        const lum = lumOf(px[i], px[i + 1], px[i + 2])
        if (px[i + 3] >= 128 && !isGold(px[i], px[i + 2]) && lum >= 0.3) marble.push(lum)
      }
      marble.sort((a, b) => a - b)
      const lo = marble[Math.floor(marble.length * 0.05)] ?? 0.3
      const hi = Math.max(lo + 0.05, marble[Math.floor(marble.length * 0.95)] ?? 1)

      dots = []
      edge = []
      for (let y = 0; y < rows; y++) {
        const row: Dot[] = []
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4
          if (px[i + 3] < 128) continue
          const tone = toneOf(px[i], px[i + 1], px[i + 2], BAYER[(y % 4) * 4 + (x % 4)], lo, hi)
          if (tone < 0) continue
          const fade = (y / rows - 0.96) / 0.04
          if (fade > 0 && Math.random() < fade) continue
          const d = { hx: ox + x * CELL, hy: oy + y * CELL, x: ox + x * CELL, y: oy + y * CELL, vx: 0, vy: 0, tone }
          dots.push(d)
          row.push(d)
        }
        edge.push(...row.slice(-3))
      }
      dots.sort((a, b) => a.tone - b.tone)

      const reach = Math.max(w, h) * 0.6
      statueBox = { x0: ox - GRID, y0: oy - GRID, x1: ox + cols * CELL, y1: oy + rows * CELL, cx, cy, reach }
      const t = text.current!.getBoundingClientRect()
      textBox = { x0: t.left - c.left - GRID, y0: t.top - c.top - GRID, x1: t.right - c.left, y1: t.bottom - c.top }
      tileCap = Math.round(((w / GRID) * (h / GRID)) * 0.03)
      tiles = []
      while (tiles.length < tileCap) spawnTile(true)
      sparks = []
    }

    function spawnTile(midway = false) {
      const b = statueBox
      for (let tries = 0; tries < 20; tries++) {
        const x = Math.floor((Math.random() * w) / GRID) * GRID
        const y = Math.floor((Math.random() * h) / GRID) * GRID
        const inside = (r: typeof textBox) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1
        if (inside(b) || inside(textBox)) continue
        const near = 1 - Math.min(1, Math.hypot(x - b.cx, y - b.cy) / b.reach)
        if (Math.random() > near * near) continue
        if (tiles.some((t) => t.x === x && t.y === y)) continue
        const life = 150 + Math.random() * 150
        tiles.push({ x, y, a: 0.06 + Math.random() * 0.12, age: midway ? Math.random() * life : 0, life })
        return
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h)

      if (!still) {
        tiles = tiles.filter((t) => ++t.age < t.life)
        if (tiles.length < tileCap && Math.random() < 0.5) spawnTile()
      }
      const lamp = mouse && !still
      if (lamp) {
        const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, LAMP)
        g.addColorStop(0, `rgb(${TONES[GOLD]} / 0.07)`)
        g.addColorStop(1, `rgb(${TONES[GOLD]} / 0)`)
        ctx.fillStyle = g
        ctx.fillRect(pointer.x - LAMP, pointer.y - LAMP, LAMP * 2, LAMP * 2)
        const x0 = Math.floor((pointer.x - LAMP) / GRID) * GRID
        const y0 = Math.floor((pointer.y - LAMP) / GRID) * GRID
        for (let x = x0; x < pointer.x + LAMP; x += GRID) {
          for (let y = y0; y < pointer.y + LAMP; y += GRID) {
            const lit = 1 - Math.hypot(x + GRID / 2 - pointer.x, y + GRID / 2 - pointer.y) / LAMP
            if (lit <= 0) continue
            ctx.fillStyle = `rgb(${FLOOR} / ${0.08 * lit * lit})`
            ctx.fillRect(x, y, GRID - 4, GRID - 4)
          }
        }
      }

      for (const t of tiles) {
        const p = t.age / t.life
        const warm = Math.min(1, Math.max(0, (p - 0.3) / 0.3))
        ctx.fillStyle = `rgb(${FLOOR} / ${t.a * Math.min(1, p / 0.3) * (1 - warm)})`
        ctx.fillRect(t.x, t.y, GRID - 4, GRID - 4)
        const lit = lamp ? Math.max(0, 1 - Math.hypot(t.x - pointer.x, t.y - pointer.y) / LAMP) : 0
        const gold = Math.max(warm, lit) * Math.min(1, (1 - p) / 0.4) * Math.min(1, p / 0.3)
        if (!gold) continue
        ctx.fillStyle = `rgb(${TONES[GOLD]} / ${0.45 * gold})`
        ctx.fillRect(t.x, t.y, GRID - 4, GRID - 4)
      }

      let tone = -1
      for (const d of dots) {
        if (d.tone !== tone) {
          tone = d.tone
          ctx.fillStyle = `rgb(${TONES[tone]})`
        }
        if (!still) {
          const dx = d.x - pointer.x
          const dy = d.y - pointer.y
          const dist = Math.hypot(dx, dy)
          if (dist < REPEL && dist > 0) {
            const push = (1 - dist / REPEL) * 3
            d.vx += (dx / dist) * push
            d.vy += (dy / dist) * push
          }
          d.vx = (d.vx + (d.hx - d.x) * 0.06) * 0.82
          d.vy = (d.vy + (d.hy - d.y) * 0.06) * 0.82
          d.x += d.vx
          d.y += d.vy
        }
        ctx.fillRect(Math.round(d.x), Math.round(d.y), CELL - 1, CELL - 1)
      }

      if (still) return
      for (let n = 0; n < 3 && sparks.length < 220 && edge.length; n++) {
        const d = edge[(Math.random() * edge.length) | 0]
        sparks.push({
          x: d.x,
          y: d.y,
          vx: 0.4 + Math.random() * 1.4,
          vy: (Math.random() - 0.65) * 0.7,
          age: 0,
          life: 120 + Math.random() * 200,
          tone: Math.random() < 0.25 ? GOLD : MARBLE,
        })
      }
      sparks = sparks.filter((s) => ++s.age < s.life)
      for (const s of sparks) {
        s.x += s.vx
        s.y += s.vy
        ctx.fillStyle = `rgb(${TONES[s.tone]} / ${1 - s.age / s.life})`
        ctx.fillRect(s.x, s.y, CELL - 1, CELL - 1)
      }
      frame = requestAnimationFrame(draw)
    }

    function onPointer(e: PointerEvent) {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
      mouse = e.pointerType === 'mouse'
    }

    const onLeave = () => (mouse = false)

    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      layout()
      draw()
    })

    img.decode().then(
      () => alive && [canvas, slot.current!, text.current!].forEach((el) => resize.observe(el)),
      () => {},
    )
    window.addEventListener('pointermove', onPointer)
    document.documentElement.addEventListener('pointerleave', onLeave)

    return () => {
      alive = false
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [slot, text])

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
}
