import { useEffect, type RefObject } from 'react'

export default function useMeanderLamp(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = ref.current!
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
  }, [ref])
}