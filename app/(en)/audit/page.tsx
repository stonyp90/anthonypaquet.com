import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Home Network Audit — Status',
  description:
    'Redacted status of the home network security audit. No private network details are published.',
  robots: { index: false, follow: false },
}

const rows: Array<[string, string, string]> = [
  ['Audit date', '14 December 2026', 'Full private audit completed'],
  ['Last full live evidence', '11 December 2026', 'Checked from inside the home network'],
  ['Connected devices', '3', 'Verified live 14 December 2026'],
  ['Guest network', 'Off', 'Verified live 14 December 2026'],
  ['UPnP (self-opening ports)', 'Being secured', 'Was on at last full check; lockdown in progress 14 December'],
  ['DLNA media sharing', 'Being secured', 'Was on at last full check; lockdown in progress 14 December'],
  ['WPS', 'Being secured', 'Was on, unused, at last full check'],
  ['DMZ', 'Off / empty', 'No device exposed, last full check'],
  ['Port forwarding', 'Under review', 'Only legitimate encrypted-mesh forwards seen at last full check'],
  ['Streaming relays (RTMP/RTSP/SRT)', 'None found', 'No relay found in any check, 29 November – 11 December'],
  ['IP location', 'Pending verification', 'Approximate city/region and ISP only, once verified'],
]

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
      <h1>Home Network Audit — Status</h1>
      <p>
        This is a redacted status page, refreshed from a private audit that is
        stored securely and updated by a daily scheduled job. It publishes no
        private addresses, device identifiers, network names, credentials, or
        configuration details — only overall status and, once verified, the
        approximate IP location (city/region and ISP).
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
      <p style={{ marginTop: 24, opacity: 0.75 }}>
        Statuses marked “being secured” reflect a lockdown in progress on
        14 December 2026 and will be updated after the next verified check.
      </p>
    </main>
  )
}
