import { useIsFetching } from '@tanstack/react-query'
import { useRef } from 'react'
import useMeanderLamp from './useMeanderLamp'

export default function GreekBorder() {
  const lamp = useRef<HTMLDivElement>(null)
  const loading = useIsFetching() > 0
  useMeanderLamp(lamp)

  return (
    <>
      <div aria-hidden className="meander meander-top absolute inset-x-0 top-0 opacity-60" />
      <div aria-hidden ref={lamp} className="meander meander-lamp meander-top absolute inset-x-0 top-0" />
      <div aria-hidden className={`meander meander-beam meander-top absolute inset-x-0 top-0 ${loading ? 'meander-beam-on' : ''}`} />
    </>
  )
}