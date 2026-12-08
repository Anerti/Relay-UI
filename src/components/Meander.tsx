import { useEffect, useRef } from 'react'

export default function Meander() {
  const lamp = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = lamp.current!
    const move = (e: PointerEvent) => {
      el.style.setProperty('--lamp-x', `${e.clientX}px`)
      el.style.opacity = e.pointerType === 'mouse' ? '1' : '0'
    }
    const leave = () => (el.style.opacity = '0')
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <>
      <div aria-hidden className="meander absolute inset-x-0 bottom-0 opacity-50" />
      <div aria-hidden ref={lamp} className="meander meander-lamp absolute inset-x-0 bottom-0" />
    </>
  )
}
