import type { Metadata } from 'next'
import MeowBackground from './meow'

// Unlisted page: not linked from the site, typed URL only, never indexed.
export const metadata: Metadata = {
  title: 'Home Network Audit — Status',
  description:
    'Redacted status of the home network security audit. No private network details are published.',
  robots: { index: false, follow: false },
}

type Tone = 'off' | 'none' | 'warn' | 'info'
const cards: Array<{ icon: string; label: string; value: string; note: string; tone: Tone; flash?: boolean }> = [
  { icon: '🛡️', label: 'UPnP · self-opening ports', value: 'Off', note: 'Verified live 14 Dec 2026', tone: 'off' },
  { icon: '🐾', label: 'DLNA', value: 'Off', note: 'DLNA media sharing — verified live 14 Dec 2026', tone: 'off', flash: true },
  { icon: '🚪', label: 'Port forwarding', value: 'None', note: 'List empty, verified live', tone: 'none' },
  { icon: '👥', label: 'Guest network', value: 'Off', note: 'Verified live 14 Dec 2026', tone: 'off' },
  { icon: '🌐', label: 'DMZ', value: 'Off', note: 'No device exposed', tone: 'off' },
  { icon: '🧭', label: 'DDNS', value: 'Off', note: 'Verified live 14 Dec 2026', tone: 'off' },
  { icon: '📞', label: 'SIP ALG', value: 'Off', note: 'Verified live 14 Dec 2026', tone: 'off' },
  { icon: '🐾', label: 'STREAMING RELAY', value: 'None found', note: 'No RTMP/RTSP/SRT/HLS relay found · Tailscale UPnP forward removed · port forwarding none', tone: 'none', flash: true },
  { icon: '🔐', label: 'WPS', value: 'Being secured', note: 'Clicked off 14 Dec 2026, verification pending', tone: 'warn' },
  { icon: '💻', label: 'Connected devices', value: '3', note: 'Computer · phone · TV, verified live', tone: 'info' },
]

const pins: Array<[string, string]> = [
  ['🏠 Home network — approximate pinpoint', 'Approximate Québec area pinpoint'],
  ['💻 Computer — 1 connected, home area', 'Approximate location only'],
  ['📱 Phone — 1 connected, home area', 'Approximate location only'],
  ['📺 TV — 1 connected, home area', 'Approximate location only'],
  ['📱 Previously connected phones', 'Seen before, not connected now — generic count only'],
]

const alarms: Array<[string, string]> = [
  ['Coverage gaps flagged', 'Periods without log coverage are flagged red in the private audit'],
  ['Removed audit alarm', 'Any missing or removed audit record triggers an alarm'],
  ['Daily refresh', 'Retroactive from 23 Sep 2026, refreshed daily, diffed against baseline'],
]

const words = ['California', 'Captain', 'Mustard', 'intelligent', 'paranoid']

export default function AuditPage() {
  return (
    <main className="audit-shell">
      <style>{`
        .audit-shell{position:relative;min-height:100vh;background:radial-gradient(1100px 600px at 80% -10%,rgba(124,58,237,.35),transparent 60%),radial-gradient(900px 500px at -10% 30%,rgba(14,165,233,.25),transparent 60%),linear-gradient(160deg,#070812,#0b1026 55%,#12081f);color:#e8eaf6;font-family:Inter,ui-sans-system,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.01em;line-height:1.6;padding:clamp(40px,8vw,84px) clamp(16px,4vw,32px) 96px;overflow:hidden}
        .audit-wrap{position:relative;z-index:1;max-width:980px;margin:0 auto}
        .audit-kicker{letter-spacing:.28em;text-transform:uppercase;font-size:12px;color:#a5b4fc;font-weight:700}
        .audit-shell h1{font-size:clamp(38px,7vw,68px);line-height:1.02;margin:14px 0 16px;font-weight:900;background:linear-gradient(90deg,#fff,#a5b4fc 55%,#f0abfc);-webkit-background-clip:text;background-clip:text;color:transparent}
        .audit-lede{max-width:680px;color:#c7cbe8;font-size:18px}
        .audit-badge{display:inline-flex;gap:8px;align-items:center;margin-top:22px;padding:8px 16px;border-radius:999px;border:1px solid rgba(52,211,153,.45);background:rgba(52,211,153,.12);color:#6ee7b7;font-weight:700;font-size:14px}
        .audit-dot{width:9px;height:9px;border-radius:50%;background:#34d399;box-shadow:0 0 14px #34d399;animation:audit-pulse 2s infinite}
        @keyframes audit-pulse{0%,100%{opacity:1}50%{opacity:.35}}
        .audit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px;margin:44px 0}
        .audit-card{background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 18px 44px rgba(0,0,0,.35);border-radius:20px;padding:22px;backdrop-filter:blur(10px);transition:transform .25s,border-color .25s,background .25s}
        .audit-card:hover{transform:translateY(-4px);border-color:rgba(165,180,252,.55);background:rgba(255,255,255,.09)}
        .audit-icon{font-size:28px}
        .audit-label{color:#aab0d6;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-top:12px}
        .audit-value{font-size:30px;font-weight:900;margin:4px 0}
        .audit-value.off{color:#34d399}.audit-value.none{color:#38bdf8}.audit-value.warn{color:#fbbf24}.audit-value.info{color:#f0abfc}
        .audit-note{color:#9aa1c7;font-size:14px}
        .audit-panel{background:linear-gradient(165deg,rgba(255,255,255,.085),rgba(255,255,255,.03));box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 24px 60px rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:28px;margin:28px 0;backdrop-filter:blur(10px)}
        .audit-panel h2{margin:0 0 8px;font-size:28px}
        .audit-muted{color:#aab0d6}
        .audit-alarm{border-color:rgba(248,113,113,.5);background:linear-gradient(160deg,rgba(220,38,38,.16),rgba(255,255,255,.04))}
        .audit-alarm h2{color:#fca5a5}
        .audit-alarm li{margin:10px 0}
        .audit-alarm strong{color:#fecaca}
        .audit-map{border:0;border-radius:18px;width:100%;height:380px;filter:saturate(.85) hue-rotate(8deg);margin-top:16px}
        .audit-video{position:relative;border-radius:24px;overflow:hidden;border:1px solid rgba(240,171,252,.45);box-shadow:0 24px 70px rgba(147,51,234,.4);margin:36px 0 8px;background:#000;aspect-ratio:16/9}
        .audit-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
        .audit-pins{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:18px 0 0}
        .audit-pins li{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:14px 16px}
        .audit-channel{display:inline-flex;align-items:center;gap:10px;margin-top:14px;padding:14px 22px;border-radius:999px;background:linear-gradient(90deg,#dc2626,#9333ea);color:#fff;font-weight:800;text-decoration:none;box-shadow:0 12px 34px rgba(220,38,38,.35);transition:transform .2s}
        .audit-channel:hover{transform:translateY(-2px) scale(1.02)}
        @keyframes audit-drift{from{transform:translateX(-12%) translateY(0) rotate(-4deg)}to{transform:translateX(112vw) translateY(-48px) rotate(4deg)}}
        .audit-word{position:fixed;left:0;z-index:0;pointer-events:none;opacity:.13;font-weight:900;white-space:nowrap;color:#c7d2fe;animation:audit-drift linear infinite;text-shadow:0 0 34px rgba(124,58,237,.65)}
        @keyframes audit-rise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
        @keyframes audit-glow{0%,100%{box-shadow:0 24px 70px rgba(147,51,234,.4)}50%{box-shadow:0 24px 90px rgba(220,38,38,.5)}}
        .audit-wrap>*{animation:audit-rise .8s cubic-bezier(.2,.8,.2,1) both}
        .audit-wrap>*:nth-child(2){animation-delay:.08s}.audit-wrap>*:nth-child(3){animation-delay:.16s}.audit-wrap>*:nth-child(4){animation-delay:.24s}.audit-wrap>*:nth-child(5){animation-delay:.32s}.audit-wrap>*:nth-child(6){animation-delay:.4s}.audit-wrap>*:nth-child(7){animation-delay:.48s}
        .audit-video{animation:audit-rise .9s cubic-bezier(.2,.8,.2,1) both,audit-glow 5s ease-in-out infinite}
        .audit-card{animation:audit-rise .7s cubic-bezier(.2,.8,.2,1) both}
        .audit-grid .audit-card:nth-child(2){animation-delay:.06s}.audit-grid .audit-card:nth-child(3){animation-delay:.12s}.audit-grid .audit-card:nth-child(4){animation-delay:.18s}.audit-grid .audit-card:nth-child(5){animation-delay:.24s}.audit-grid .audit-card:nth-child(6){animation-delay:.3s}.audit-grid .audit-card:nth-child(7){animation-delay:.36s}.audit-grid .audit-card:nth-child(8){animation-delay:.42s}.audit-grid .audit-card:nth-child(9){animation-delay:.48s}.audit-grid .audit-card:nth-child(10){animation-delay:.54s}
        @keyframes audit-flash{0%,100%{opacity:1;color:#fde68a;text-shadow:0 0 18px rgba(251,191,36,.9)}50%{opacity:.25;color:#fff;text-shadow:none}}
        .audit-flash{font-size:19px;font-weight:900;letter-spacing:.14em;animation:audit-flash 1.1s steps(1) infinite}
        .audit-ears{display:flex;gap:120px;margin:10px 0 -26px 26px;color:#f0abfc;font-size:30px;text-shadow:0 0 18px rgba(240,171,252,.8)}
        .audit-whiskers{color:#a5b4fc;letter-spacing:.4em;margin:-6px 0 8px;opacity:.8}
        .audit-pin{text-align:center}
        .audit-pin-label{font-weight:800;color:#fff;background:rgba(147,51,234,.35);border:1px solid rgba(240,171,252,.5);border-radius:999px;padding:5px 12px;display:inline-block;font-size:13px}
        .audit-paw{font-size:28px;margin:8px 0 2px;filter:drop-shadow(0 6px 14px rgba(240,171,252,.55))}
        .audit-paws{font-size:16px;letter-spacing:.7em;opacity:.55;margin-top:22px;text-align:center;transform:rotate(-3deg)}
        .audit-card{border-radius:26px 26px 26px 8px}
        .audit-panel{border-radius:30px 30px 30px 10px}
        @media (max-width:640px){.audit-grid{grid-template-columns:1fr 1fr;gap:12px}.audit-card{padding:16px}.audit-value{font-size:23px}.audit-flash{font-size:15px}.audit-ears{gap:74px;margin-left:14px}.audit-map{height:300px}.audit-panel{padding:20px}.audit-lede{font-size:16px}}
        @media (max-width:400px){.audit-grid{grid-template-columns:1fr}}
        @media (prefers-reduced-motion:reduce){.audit-word,.audit-dot,.audit-wrap>*,.audit-video,.audit-card,.audit-flash{animation:none}.audit-flash{opacity:1;color:#fde68a}.audit-card,.audit-channel{transition:none}}
      `}</style>
      {words.map((word, i) => (
        <span
          key={word}
          className="audit-word"
          aria-hidden="true"
          style={{
            top: `${7 + i * 19}%`,
            fontSize: 34 + i * 10,
            animationDuration: `${26 + i * 7}s`,
            animationDelay: `${-i * 6}s`,
          }}
        >
          {word}
        </span>
      ))}
      <div className="audit-wrap">
        <div className="audit-kicker">🐾 Miaou miaou · 14 December 2026 🐾</div>
        <div className="audit-ears" aria-hidden="true"><span>▲</span><span>▲</span></div>
        <h1>🐱 Home Network Audit</h1>
        <div className="audit-whiskers" aria-hidden="true">〰 〰 〰 &nbsp;·&nbsp; 〰 〰 〰</div>
        <p className="audit-lede">
          Redacted status only, refreshed from a private audit stored securely
          and updated daily. No private addresses, device identifiers, network
          names, credentials, or configuration details — only overall status
          and the approximate IP location.
        </p>
        <div className="audit-badge">
          <span className="audit-dot" /> Locked down · no relay · no open ports
        </div>

        <div className="audit-video">
          <iframe
            title="La Vermine de Québec — DJ Cat, generated 4K"
            src="https://www.youtube-nocookie.com/embed/d4Gl6OIRPqc?autoplay=1&mute=1&playsinline=1&rel=0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <p className="audit-muted" style={{ textAlign: 'center' }}>
          🐱 DJ Cat — La Vermine de Québec, generated 4K. Tap the video for
          sound, tap anywhere for the meow.
        </p>

        <section className="audit-grid" aria-label="Audit status">
          {cards.map((c) => (
            <article key={c.label} className="audit-card">
              <div className="audit-icon" aria-hidden="true">{c.icon}</div>
              <div className={c.flash ? 'audit-label audit-flash' : 'audit-label'}>{c.flash ? `⚡ ${c.label} ⚡` : c.label}</div>
              <div className={`audit-value ${c.tone}`}>{c.value}</div>
              <div className="audit-note">{c.note}</div>
            </article>
          ))}
        </section>

        <section className="audit-panel audit-alarm" aria-label="Gap and alarm status">
          <h2>🔴 Gap &amp; alarm watch</h2>
          <p className="audit-muted">
            Status only — details stay in the private audit.
          </p>
          <ul>
            {alarms.map(([label, note]) => (
              <li key={label}>
                <strong>🚨 {label}</strong> — {note}
              </li>
            ))}
          </ul>
        </section>

        <section className="audit-panel" aria-label="Approximate location">
          <h2>📍 Approximate location</h2>
          <p className="audit-muted">
            Québec area, Bell — city/region level only, never an exact address.
          </p>
          <iframe
            title="Approximate location map — Québec area"
            src="https://www.google.com/maps?q=Qu%C3%A9bec%20City%2C%20QC&z=9&output=embed"
            className="audit-map"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <ul className="audit-pins">
            {pins.map(([label, note]) => (
              <li key={label} className="audit-pin">
                <div className="audit-pin-label">{label}</div>
                <div className="audit-paw" aria-hidden="true">🐾</div>
                <div className="audit-note">{note}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className="audit-panel" aria-label="La Vermine de Québec">
          <h2>🐱 La Vermine de Québec</h2>
          <p className="audit-muted">Miaou miaou — the channel, right here.</p>
          <a
            className="audit-channel"
            href="https://www.youtube.com/channel/UCb6bB-dy9iYmYFef1OrjPmw"
          >
            ▶ youtube.com/@LaVermineDeQuebec
          </a>
          <div>
            <MeowBackground />
          </div>
          <p className="audit-note" style={{ marginTop: 18 }}>
            🔒 Privacy: visits to this page are logged server-side for the
            security audit (time, IP address, approximate city/country/ISP,
            browser). The list is private and never shown publicly.
          </p>
          <div className="audit-paws" aria-hidden="true">🐾 🐾 🐾 🐾 🐾 🐾 🐾</div>
        </section>
      </div>
    </main>
  )
}
