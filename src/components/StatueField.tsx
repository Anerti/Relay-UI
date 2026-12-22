import { useEffect, useRef, type RefObject } from 'react'

const CELL = 3
const GRID = 18
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const REPEL = 70
const LAMP = 170
const SWEEP = 80

const TONES = ['87 83 78', '231 229 228', '184 144 46']
const FLOOR = '120 113 108'
const NIGHT = 0
const MARBLE = 1
const GOLD = 2

type Dot = {
  key: number
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
  tone: number
  a: number
  hit: number
  next: number
  leaving: boolean
}
type Mote = { x: number; y: number; a: number; age: number; life: number; vx: number; vy: number; tone: number; phase: number }
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; tone: number }

const lumOf = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b) / 255
const isGold = (r: number, b: number) => r - b > 45 && r > 110
const cellNoise = (key: number) => ((key * 2654435761) >>> 0) / 2 ** 32

function toneOf(r: number, g: number, b: number, threshold: number, lo: number, hi: number): number {
  const lum = lumOf(r, g, b)
  if (isGold(r, b)) return lum * 24 > threshold ? GOLD : -1
  if (lum < 0.3) return threshold < 3 + lum * 12 ? NIGHT : -1
  const t = Math.min(1, Math.max(0, (lum - lo) / (hi - lo)))
  return t * 16 > threshold ? MARBLE : -1
}

export default function StatueField({
  slot,
  poses,
  pose = 0,
}: {
  slot?: RefObject<HTMLElement | null>
  poses: string[]
  pose?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const poseRef = useRef(pose)
  const morphTo = useRef<(p: number) => void>(undefined)
  const syncSlot = useRef<() => void>(() => {})

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -1e4, y: -1e4 }
    let dots: Dot[] = []
    let edge: Dot[] = []
    let motes: Mote[] = []
    let moteCap = 0
    let statueBox = { x0: 0, y0: 0, x1: 0, y1: 0 }
    let sparks: Spark[] = []
    let mouse = false
    let w = 0
    let h = 0
    let frame = 0
    let alive = true
    let tick = 0
    let settleAt = -1
    let grid: { ox: number; oy: number; cols: number } | null = null
    let cells: Map<number, number>[] = []
    let edges: Set<number>[] = []

    let imgs: HTMLImageElement[] = []
    let ready = false

    function load() {
      if (imgs.length || !slot?.current?.offsetHeight) return false
      imgs = poses.map((src) => Object.assign(new Image(), { src }))
      Promise.all(imgs.map((im) => im.decode())).then(
        () => {
          if (!alive) return
          ready = true
          relayout()
        },
        () => {},
      )
      return true
    }

    function relayout() {
      cancelAnimationFrame(frame)
      layout()
      draw()
    }

    function layout() {
      const dpr = devicePixelRatio || 1
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      dots = []
      edge = []
      grid = null
      statueBox = { x0: 0, y0: 0, x1: 0, y1: 0 }
      if (slot?.current && ready) placeStatue(slot.current)
      moteCap = Math.round(((w / GRID) * (h / GRID)) * 0.06)
      motes = []
      while (motes.length < moteCap) spawnMote(true)
      sparks = []
    }

    function placeStatue(slotEl: HTMLElement) {
      const c = canvas.getBoundingClientRect()
      const s = slotEl.getBoundingClientRect()
      const img = imgs[0]
      const figH = Math.min(s.height, (s.width * img.height) / img.width)
      const rows = Math.floor(figH / CELL)
      const cols = Math.round((rows * img.width) / img.height)
      if (!rows || !cols) return
      const cx = s.left - c.left + s.width / 2
      const cy = s.top - c.top + s.height / 2
      const ox = cx - (cols * CELL) / 2
      const oy = cy - (rows * CELL) / 2
      grid = { ox, oy, cols }
      cells = imgs.map((im) => cellsOf(im, cols, rows))
      edges = cells.map((m) => {
        const keys = [...m.keys()]
        return new Set(keys.filter((k, i) => Math.floor(keys[i + 3] / cols) !== Math.floor(k / cols)))
      })
      buildDots()

      statueBox = { x0: ox - GRID, y0: oy - GRID, x1: ox + cols * CELL, y1: oy + rows * CELL }
    }

    function cellsOf(img: HTMLImageElement, cols: number, rows: number) {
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

      const out = new Map<number, number>()
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const key = y * cols + x
          const i = key * 4
          if (px[i + 3] < 128) continue
          const tone = toneOf(px[i], px[i + 1], px[i + 2], BAYER[(y % 4) * 4 + (x % 4)], lo, hi)
          if (tone < 0) continue
          const fade = (y / rows - 0.96) / 0.04
          if (fade > 0 && cellNoise(key) < fade) continue
          out.set(key, tone)
        }
      }
      return out
    }

    function makeDot(key: number, tone: number, a: number): Dot {
      const { ox, oy, cols } = grid!
      const hx = ox + (key % cols) * CELL
      const hy = oy + Math.floor(key / cols) * CELL
      return { key, hx, hy, x: hx, y: hy, vx: 0, vy: 0, tone, a, hit: -1, next: tone, leaving: false }
    }

    function buildDots() {
      const p = poseRef.current
      dots = [...cells[p]].map(([key, tone]) => makeDot(key, tone, 1)).sort((a, b) => a.tone - b.tone)
      edge = dots.filter((d) => edges[p].has(d.key))
    }

    function morph(p: number) {
      if (!grid) return
      if (still) {
        buildDots()
        draw()
        return
      }
      const target = cells[p]
      const b = statueBox
      const hitAt = (d: Dot) => tick + ((d.hx - b.x0) / (b.x1 - b.x0)) * SWEEP + Math.random() * 14
      const seen = new Set<number>()
      for (const d of dots) {
        if (d.leaving) continue
        seen.add(d.key)
        d.hit = hitAt(d)
        d.next = target.get(d.key) ?? -1
      }
      for (const [key, tone] of target) {
        if (seen.has(key)) continue
        const d = makeDot(key, tone, 0)
        d.hit = hitAt(d) + 10
        dots.push(d)
      }
      dots.sort((a, b) => a.tone - b.tone)
      edge = dots.filter((d) => !d.leaving && edges[p].has(d.key))
      settleAt = tick + SWEEP + 90
    }

    function spawnMote(midway = false) {
      const b = statueBox
      const c = canvas.getBoundingClientRect()
      const calm = Array.from(canvas.parentElement!.querySelectorAll('[data-no-motes]'), (el) => {
        const t = el.getBoundingClientRect()
        return { x0: t.left - c.left - GRID, y0: t.top - c.top - GRID, x1: t.right - c.left, y1: t.bottom - c.top }
      })
      for (let tries = 0; tries < 20; tries++) {
        const x = Math.random() * w
        const y = Math.random() * h
        if ([b, ...calm].some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)) continue
        const life = 300 + Math.random() * 400
        motes.push({
          x,
          y,
          a: 0.25 + Math.random() * 0.45,
          age: midway ? Math.random() * life : 0,
          life,
          vx: (Math.random() - 0.5) * 0.1,
          vy: -0.1 - Math.random() * 0.25,
          tone: Math.random() < 0.35 ? GOLD : MARBLE,
          phase: Math.random() * Math.PI * 2,
        })
        return
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h)

      if (!still) {
        motes = motes.filter((t) => ++t.age < t.life)
        if (motes.length < moteCap) spawnMote()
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

      for (const t of motes) {
        if (!still) {
          t.x += t.vx + Math.sin(t.age * 0.03 + t.phase) * 0.15
          t.y += t.vy
        }
        const fade = Math.sin((Math.PI * t.age) / t.life)
        const lit = lamp ? Math.max(0, 1 - Math.hypot(t.x - pointer.x, t.y - pointer.y) / LAMP) : 0
        ctx.fillStyle = `rgb(${TONES[t.tone]} / ${Math.min(1, (t.a + lit * 0.5) * fade)})`
        ctx.fillRect(Math.round(t.x), Math.round(t.y), CELL - 1, CELL - 1)
      }

      if (!still) tick++
      let tone = -1
      for (const d of dots) {
        if (!still) {
          if (d.hit >= 0 && tick >= d.hit) {
            d.hit = -1
            if (d.next < 0) {
              d.leaving = true
              d.vx += 1 + Math.random() * 2.5
              d.vy += (Math.random() - 0.7) * 1.2
            } else if (d.a === 0) {
              d.tone = d.next
              d.x = d.hx - 30 - Math.random() * 90
              d.y = d.hy + (Math.random() - 0.5) * 40
              d.a = 0.01
            } else {
              d.tone = d.next
              d.vx += 1.5 + Math.random() * 2.5
              d.vy -= Math.random() * 1.2
            }
          }
          if (d.a === 0) continue
          if (d.leaving) {
            d.vx = d.vx * 0.99 + 0.03
            d.vy *= 0.99
            d.a = Math.max(0, d.a - 0.012)
          } else {
            const dx = d.x - pointer.x
            const dy = d.y - pointer.y
            const dist = Math.hypot(dx, dy)
            if (dist < REPEL && dist > 0) {
              const push = (1 - dist / REPEL) * 3
              d.vx += (dx / dist) * push
              d.vy += (dy / dist) * push
            }
            const [k, damp] = d.a < 1 ? [0.025, 0.9] : [0.06, 0.82]
            d.vx = (d.vx + (d.hx - d.x) * k) * damp
            d.vy = (d.vy + (d.hy - d.y) * k) * damp
            if (d.a < 1) d.a = Math.min(1, d.a + 0.02)
          }
          d.x += d.vx
          d.y += d.vy
        }
        if (d.a < 1) {
          ctx.fillStyle = `rgb(${TONES[d.tone]} / ${d.a})`
          tone = -1
        } else if (d.tone !== tone) {
          tone = d.tone
          ctx.fillStyle = `rgb(${TONES[tone]})`
        }
        ctx.fillRect(Math.round(d.x), Math.round(d.y), CELL - 1, CELL - 1)
      }
      if (tick === settleAt) dots = dots.filter((d) => !d.leaving).sort((a, b) => a.tone - b.tone)
      else if (tick % 20 === 0) dots = dots.filter((d) => !d.leaving || d.a > 0)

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

    const resize = new ResizeObserver(() => load() || relayout())
    let observedSlot: HTMLElement | null = null
    const attachSlot = () => {
      const current = slot?.current ?? null
      if (current === observedSlot) return
      if (observedSlot) resize.unobserve(observedSlot)
      observedSlot = current
      if (current) {
        resize.observe(current)
        if (!load() && ready) relayout()
      } else if (ready) {
        layout()
        draw()
      }
    }

    morphTo.current = (p) => morph(p)
    syncSlot.current = attachSlot
    resize.observe(canvas)
    attachSlot()
    window.addEventListener('pointermove', onPointer)
    document.documentElement.addEventListener('pointerleave', onLeave)

    return () => {
      alive = false
      cancelAnimationFrame(frame)
      resize.disconnect()
      syncSlot.current = () => {}
      window.removeEventListener('pointermove', onPointer)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [slot, poses])

  useEffect(() => {
    syncSlot.current()
  })

  useEffect(() => {
    if (poseRef.current === pose) return
    poseRef.current = pose
    morphTo.current?.(pose)
  }, [pose])

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
}
