import type { Metadata } from 'next'
import MeowBackground from './meow'

// Unlisted page: not linked from the site, typed URL only, never indexed.
export const metadata: Metadata = {
  title: 'Home Network Audit — Status',
  description:
    'Redacted status of the home network security audit. No private network details are published.',
  robots: { index: false, follow: false },
}

const rows: Array<[string, string, string]> = [
  ['Audit date', '14 December 2026', 'Full private audit, stored securely, refreshed daily'],
  ['Connected devices', '3', 'Verified live 14 December 2026'],
  ['Guest network', 'Off', 'Verified live 14 December 2026'],
  ['UPnP (self-opening ports)', 'Off', 'Verified live 14 December 2026'],
  ['DLNA media sharing', 'Off', 'Verified live 14 December 2026'],
  ['SIP ALG', 'Off', 'Verified live 14 December 2026'],
  ['DMZ', 'Off', 'No device exposed, verified live 14 December 2026'],
  ['DDNS', 'Off', 'Verified live 14 December 2026'],
  ['Port forwarding', 'None', 'List empty, verified live 14 December 2026'],
  ['WPS', 'Being secured', 'Clicked off 14 December 2026, verification pending'],
  ['Streaming relays (RTMP/RTSP/SRT)', 'None found', 'No relay found in any check'],
  ['IP location', 'Québec area, Bell (approximate)', 'City/region level only, never exact'],
]

const pins: Array<[string, string]> = [
  ['📍 Home network', 'Approximate Québec area pinpoint'],
  ['💻 Computer', '1 connected'],
  ['📱 Phone', '1 connected'],
  ['📺 TV', '1 connected'],
  ['📱 Previously connected phones', 'Seen before, not connected now — generic count only'],
]

const words = ['California', 'Captain', 'Mustard', 'intelligent', 'paranoid']

export default function AuditPage() {
  return (
    <main
      style={{
        maxWidth: 760,
        margin: '0 auto',
        padding: '64px 24px',
        fontFamily: 'system-ui, sans-serif',
        lineHeight: 1.6,
      }}
    >
      <style>{`
        @keyframes audit-drift {
          from { transform: translateX(-10%) translateY(0) rotate(-4deg); }
          to { transform: translateX(110vw) translateY(-40px) rotate(4deg); }
        }
        .audit-word {
          position: fixed;
          left: 0;
          z-index: 0;
          pointer-events: none;
          opacity: 0.14;
          font-weight: 800;
          white-space: nowrap;
          animation: audit-drift linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .audit-word { animation: none; }
        }
      `}</style>
      {words.map((word, i) => (
        <span
          key={word}
          className="audit-word"
          aria-hidden="true"
          style={{
            top: `${8 + i * 18}%`,
            fontSize: 28 + i * 8,
            animationDuration: `${26 + i * 7}s`,
            animationDelay: `${-i * 6}s`,
          }}
        >
          {word}
        </span>
      ))}
      <h1>Home Network Audit — Status</h1>
      <p>
        Redacted status only, refreshed from a private audit stored securely
        and updated by a daily scheduled job. No private addresses, device
        identifiers, network names, credentials, or configuration details are
        published — only overall status and the approximate IP location.
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          {rows.map(([label, value, note]) => (
            <tr key={label} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '10px 8px', fontWeight: 600 }}>{label}</td>
              <td style={{ padding: '10px 8px' }}>{value}</td>
              <td style={{ padding: '10px 8px', opacity: 0.75 }}>{note}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 style={{ marginTop: 40 }}>Approximate location</h2>
      <p style={{ opacity: 0.75 }}>
        Pinpoint is approximate, city/region level (Québec area, Bell) — never
        an exact address.
      </p>
      <iframe
        title="Approximate location map — Québec area"
        src="https://www.google.com/maps?q=Qu%C3%A9bec%20City%2C%20QC&z=9&output=embed"
        width="100%"
        height="360"
        style={{ border: 0, borderRadius: 12 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <ul>
        {pins.map(([label, note]) => (
          <li key={label}>
            <strong>{label}</strong> — {note}
          </li>
        ))}
      </ul>

      <h2 style={{ marginTop: 40 }}>La Vermine de Québec</h2>
      <p>
        <a href="https://www.youtube.com/channel/UCb6bB-dy9iYmYFef1OrjPmw">
          youtube.com/@LaVermineDeQuebec
        </a>{' '}
        — miaou miaou. 🐱
      </p>
      <MeowBackground />
    </main>
  )
}
