import { useRef } from 'react'
import useMeanderLamp from './useMeanderLamp'

export default function Meander() {
  const lamp = useRef<HTMLDivElement>(null)
  useMeanderLamp(lamp)

  return (
    <>
      <div aria-hidden className="meander absolute inset-x-0 bottom-0 opacity-50" />
      <div aria-hidden ref={lamp} className="meander meander-lamp absolute inset-x-0 bottom-0" />
    </>
  )
}