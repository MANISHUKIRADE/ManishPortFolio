import { lazy, Suspense, useEffect, useRef, useState } from 'react'

const HoloCore = lazy(() => import('./HoloCore'))

/** True only where the 3D scene is worth its download: a capable desktop with motion allowed. */
export function canRenderHologram() {
  if (typeof window === 'undefined') return false
  if (!window.matchMedia('(min-width: 1041px) and (hover: hover)').matches) return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export default function HoloStage() {
  const stage = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(true)

  // Stop rendering frames while the stage is off screen or the tab is in the background.
  useEffect(() => {
    const node = stage.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 })
    observer.observe(node)
    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div
      className="holo"
      ref={stage}
      role="img"
      aria-label="Hologram of Kyara: a central hub coordinating 16 specialist agents behind privacy and approval gates"
    >
      <div className="holo__canvas">
        <Suspense fallback={null}>
          <HoloCore active={inView && tabVisible} />
        </Suspense>
      </div>
      <div className="holo__scan" aria-hidden="true" />
      <div className="holo__hud" aria-hidden="true">
        <span className="holo__chip holo__chip--title"><i />kyara / agent mesh</span>
        <span className="holo__chip holo__chip--agents"><b>16</b> specialist agents</span>
        <span className="holo__chip holo__chip--gate">privacy gate</span>
        <span className="holo__chip holo__chip--approval">human approval</span>
        <span className="holo__corner holo__corner--tl" />
        <span className="holo__corner holo__corner--tr" />
        <span className="holo__corner holo__corner--bl" />
        <span className="holo__corner holo__corner--br" />
      </div>
    </div>
  )
}
