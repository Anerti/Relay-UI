import { useRef } from 'react'
import useMeanderLamp from './useMeanderLamp'

export default function GreekBorder() {
  const lamp = useRef<HTMLDivElement>(null)
  useMeanderLamp(lamp)

  return (
    <>
      <div aria-hidden className="meander meander-top absolute inset-x-0 top-0 opacity-60" />
      <div aria-hidden ref={lamp} className="meander meander-lamp meander-top absolute inset-x-0 top-0" />
    </>
  )
}