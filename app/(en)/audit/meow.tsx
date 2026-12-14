'use client'

import { useEffect, useRef, useState } from 'react'

// Original synthesized cat meow (WebAudio, no audio file, no copyrighted
// sound). Browsers block autoplay with sound, so it starts on the first
// interaction anywhere on the page, at low volume, with a mute toggle.
function meow(ctx: AudioContext) {
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(620, t)
  osc.frequency.exponentialRampToValueAtTime(980, t + 0.18)
  osc.frequency.exponentialRampToValueAtTime(540, t + 0.42)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.05, t + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + 0.5)
}

export default function MeowBackground() {
  const [on, setOn] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)

  const start = () => {
    if (timer.current) return
    ctxRef.current ??= new AudioContext()
    void ctxRef.current.resume()
    meow(ctxRef.current)
    timer.current = setInterval(() => {
      if (ctxRef.current) meow(ctxRef.current)
    }, 9000)
    setOn(true)
  }

  const stop = () => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
    setOn(false)
  }

  useEffect(() => {
    const once = () => start()
    window.addEventListener('pointerdown', once, { once: true })
    return () => {
      window.removeEventListener('pointerdown', once)
      if (timer.current) clearInterval(timer.current)
    }
  }, [])

  return (
    <button
      type="button"
      onClick={() => (on ? stop() : start())}
      aria-pressed={on}
      style={{
        marginTop: 16,
        padding: '8px 14px',
        borderRadius: 999,
        border: '1px solid #ccc',
        background: 'transparent',
        cursor: 'pointer',
        font: 'inherit',
      }}
    >
      {on ? '🔇 Miaou miaou — mute' : '🐱 Miaou miaou — sound on'}
    </button>
  )
}
