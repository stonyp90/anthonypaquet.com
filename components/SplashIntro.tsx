'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useMotionPreference } from './useMotionPreference'

const SEEN_KEY = 'ap-splash-intro-seen'
const FADE_MS = 600
const SAFETY_MS = 9000

const SKIP_LABEL: Record<'en' | 'fr' | 'zh-CN', string> = {
  en: 'Skip',
  fr: 'Passer',
  'zh-CN': '跳过',
}

type Phase = 'showing' | 'leaving' | 'gone'

/**
 * Full screen intro film shown on arrival, dismissed into the page.
 * Plays at most once per session, never for reduced motion, and the
 * page stays reachable if the video cannot play.
 */
export default function SplashIntro({ lang }: { lang: 'en' | 'fr' | 'zh-CN' }) {
  const reduceMotion = useMotionPreference()
  const [phase, setPhase] = useState<Phase>('showing')
  const videoRef = useRef<HTMLVideoElement>(null)

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1')
    } catch {
      // Storage can be unavailable in hardened browsers. The intro
      // still dismisses for this page view.
    }
    setPhase((current) => (current === 'showing' ? 'leaving' : current))
  }, [])

  useEffect(() => {
    let seen = false
    try {
      seen = window.sessionStorage.getItem(SEEN_KEY) === '1'
    } catch {
      seen = false
    }
    if (seen || reduceMotion) setPhase('gone')
  }, [reduceMotion])

  useEffect(() => {
    if (phase !== 'showing') return
    videoRef.current?.play().catch(() => undefined)
    const timer = window.setTimeout(dismiss, SAFETY_MS)
    return () => window.clearTimeout(timer)
  }, [phase, dismiss])

  useEffect(() => {
    if (phase !== 'leaving') return
    const timer = window.setTimeout(() => setPhase('gone'), FADE_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (phase === 'gone') return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [phase])

  if (phase === 'gone') return null

  return (
    <div
      data-splash-intro
      className="fixed inset-0 z-[100] flex items-center justify-center bg-paper"
      style={{
        opacity: phase === 'leaving' ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease`,
        pointerEvents: phase === 'leaving' ? 'none' : 'auto',
      }}
    >
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        src="/splash.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onEnded={dismiss}
        onError={dismiss}
      />
      <button type="button" onClick={dismiss} className="btn-ghost absolute bottom-6 right-6">
        {SKIP_LABEL[lang]}
      </button>
    </div>
  )
}
