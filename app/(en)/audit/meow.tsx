'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Original synthesized cat meow (WebAudio, no audio file, nothing
// copyrighted). Anthony wants the cat sound on arrival: we attempt it on
// load, and because browsers block unmuted autoplay before interaction,
// the very first pointer / key / scroll / tap anywhere starts it.
// Low volume, clear toggle to mute.
function meow(ctx: AudioContext, delay = 0, pitch = 1) {
  const t = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(620 * pitch, t)
  osc.frequency.exponentialRampToValueAtTime(980 * pitch, t + 0.18)
  osc.frequency.exponentialRampToValueAtTime(540 * pitch, t + 0.42)
  osc2.type = 'triangle'
  osc2.frequency.setValueAtTime(1240 * pitch, t)
  osc2.frequency.exponentialRampToValueAtTime(1960 * pitch, t + 0.18)
  osc2.frequency.exponentialRampToValueAtTime(1080 * pitch, t + 0.42)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.045, t + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
  osc.connect(gain)
  osc2.connect(gain)
  gain.connect(ctx.destination)
  osc.start(t)
  osc2.start(t)
  osc.stop(t + 0.5)
  osc2.stop(t + 0.5)
}

export default function MeowBackground() {
  const [on, setOn] = useState(false)
  const [armed, setArmed] = useState(true)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const mutedRef = useRef(false)

  const start = useCallback(() => {
    if (timer.current || mutedRef.current) return
    try {
      ctxRef.current ??= new AudioContext()
    } catch {
      return
    }
    void ctxRef.current.resume().then(() => {
      if (!ctxRef.current || mutedRef.current || timer.current) return
      if (ctxRef.current.state !== 'running') return
      meow(ctxRef.current)
      meow(ctxRef.current, 0.55, 1.12)
      timer.current = setInterval(() => {
        if (ctxRef.current) meow(ctxRef.current, 0, 0.95 + Math.random() * 0.2)
      }, 9000)
      setOn(true)
      setArmed(false)
    })
  }, [])

  const stop = useCallback(() => {
    mutedRef.current = true
    if (timer.current) clearInterval(timer.current)
    timer.current = null
    setOn(false)
    setArmed(false)
  }, [])

  const toggle = () => {
    if (on) {
      stop()
    } else {
      mutedRef.current = false
      start()
    }
  }

  useEffect(() => {
    // Record this visit server-side (private audit log, see privacy notice).
    try {
      const beacon = new Blob(['1'], { type: 'text/plain' })
      if (!navigator.sendBeacon('/__audit-visit', beacon)) {
        void fetch('/__audit-visit', { method: 'POST', keepalive: true }).catch(() => {})
      }
    } catch {
      void fetch('/__audit-visit', { method: 'POST', keepalive: true }).catch(() => {})
    }
    // Attempt on arrival, then first interaction of any kind.
    start()
    const events = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'] as const
    const once = () => start()
    events.forEach((e) => window.addEventListener(e, once, { passive: true }))
    return () => {
      events.forEach((e) => window.removeEventListener(e, once))
      if (timer.current) clearInterval(timer.current)
    }
  }, [start])

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      style={{
        marginTop: 20,
        padding: '12px 22px',
        borderRadius: 999,
        border: '1px solid rgba(240,171,252,.55)',
        background: on
          ? 'linear-gradient(90deg,rgba(147,51,234,.55),rgba(220,38,38,.45))'
          : 'rgba(255,255,255,.07)',
        color: '#fff',
        cursor: 'pointer',
        font: 'inherit',
        fontWeight: 800,
        boxShadow: '0 10px 30px rgba(147,51,234,.35)',
      }}
    >
      {on
        ? '🔇 Miaou miaou — mute'
        : armed
          ? '🐱 Miaou miaou — tap anywhere for cat sound'
          : '🐱 Miaou miaou — sound on'}
    </button>
  )
}
