import type { Metadata } from 'next'
import MeowBackground from './meow'

// Unlisted page: not linked from the site, typed URL only, never indexed.
export const metadata: Metadata = {
  title: 'Audit réseau maison — respire',
  description:
    'Statut expurgé de l’audit de sécurité du réseau maison. Aucun détail privé publié. Respire, respect is mutual.',
  robots: { index: false, follow: false },
}

type Tone = 'off' | 'none' | 'warn' | 'info'
const cards: Array<{ icon: string; label: string; value: string; note: string; tone: Tone; flash?: boolean }> = [
  { icon: '🛡️', label: 'UPnP · ports qui s’ouvrent tout seuls', value: 'Fermé', note: 'Vérifié live le 14 déc. 2026 · respire', tone: 'off' },
  { icon: '🐾', label: 'DLNA', value: 'Off', note: 'Partage média DLNA — vérifié live le 14 déc. 2026', tone: 'off', flash: true },
  { icon: '🚪', label: 'Redirection de port', value: 'Aucune', note: 'Liste vide, vérifié live', tone: 'none' },
  { icon: '👥', label: 'Réseau invité', value: 'Fermé', note: 'Vérifié live le 14 déc. 2026', tone: 'off' },
  { icon: '🌐', label: 'DMZ', value: 'Fermé', note: 'Aucun appareil exposé', tone: 'off' },
  { icon: '🧭', label: 'DDNS', value: 'Fermé', note: 'Vérifié live le 14 déc. 2026', tone: 'off' },
  { icon: '📞', label: 'SIP ALG', value: 'Fermé', note: 'Vérifié live le 14 déc. 2026', tone: 'off' },
  { icon: '🐾', label: 'STREAMING RELAY', value: 'Aucun trouvé', note: 'Aucun relais RTMP/RTSP/SRT/HLS · forward UPnP retiré · redirection aucune · respire', tone: 'none', flash: true },
  { icon: '🔐', label: 'WPS', value: 'En sécurisation', note: 'Cliqué fermé le 14 déc. 2026, vérification en attente', tone: 'warn' },
  { icon: '💻', label: 'Appareils connectés', value: '3', note: 'Ordi · téléphone · TV, vérifié live', tone: 'info' },
]

const pins: Array<{ label: string; note: string; x: string; y: string }> = [
  { label: '🏠 Réseau maison', note: 'Point approximatif, région de Québec · respire', x: '50%', y: '46%' },
  { label: '💻 Ordi · 1 connecté', note: 'À la maison, localisation approximative seulement', x: '30%', y: '30%' },
  { label: '📱 Téléphone · 1 connecté', note: 'À la maison, localisation approximative seulement', x: '70%', y: '28%' },
  { label: '📺 TV · 1 connectée', note: 'À la maison, localisation approximative seulement', x: '66%', y: '66%' },
  { label: '📱 Déjà connectés avant', note: 'Pas connectés là — compte générique seulement', x: '28%', y: '68%' },
]

const alarms: Array<[string, string]> = [
  ['Trous de couverture signalés', 'Les périodes sans logs sont en rouge dans l’audit privé · respire'],
  ['Alarme audit retiré', 'Tout audit manquant ou retiré déclenche une alarme'],
  ['Rafraîchi chaque jour', 'Rétroactif depuis le 23 sept. 2026, comparé à la base chaque jour'],
]

const wordsRight = ['California', 'Captain', 'Mustard', 'intelligent', 'paranoid', 'DLNA', 'STREAMING RELAY', 'UPnP', 'WPS', 'backdoor? non.']
const wordsLeft = ['respire', 'respect is mutual', 'respire', 'miaou miaou', 'respect', 'respire', 'confiance', 'paix', 'respire', 'merci']

const css = `
.audit-shell{--ink:#f4f2ff;--mut:#b9bce0;--dim:#8f94c4;--line:rgba(255,255,255,.13);--glass:linear-gradient(155deg,rgba(255,255,255,.10),rgba(255,255,255,.03));position:relative;min-height:100vh;color:var(--ink);font-family:Inter,ui-sans-system,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.015em;line-height:1.6;padding:28px clamp(16px,4vw,40px) 110px;overflow:hidden;background:#060613}
.audit-bg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(1000px 620px at 85% -8%,rgba(168,85,247,.42),transparent 62%),radial-gradient(880px 560px at -12% 22%,rgba(14,165,233,.30),transparent 60%),radial-gradient(760px 520px at 55% 108%,rgba(249,115,22,.20),transparent 62%),linear-gradient(165deg,#070716,#0a0d28 52%,#170a26)}
.audit-bg:before{content:"";position:absolute;inset:0;opacity:.5;background-image:radial-gradient(rgba(255,255,255,.16) 1px,transparent 1px);background-size:26px 26px;mask-image:linear-gradient(180deg,black,transparent 72%)}
.audit-bg:after{content:"";position:absolute;width:54vw;height:54vw;right:-18vw;top:-24vw;border-radius:50%;background:conic-gradient(from 40deg,rgba(240,171,252,.22),rgba(56,189,248,.10),rgba(251,191,36,.16),rgba(240,171,252,.22));filter:blur(70px);animation:audit-aurora 16s ease-in-out infinite alternate}
@keyframes audit-aurora{to{transform:translate(-7vw,6vw) rotate(38deg) scale(1.12)}}
.audit-wrap{position:relative;z-index:2;max-width:1120px;margin:0 auto}
.audit-top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 16px;border:1px solid var(--line);border-radius:999px;background:rgba(10,12,34,.55);backdrop-filter:blur(18px);box-shadow:0 18px 50px rgba(0,0,0,.35)}
.audit-brand{font-weight:900;letter-spacing:.02em}.audit-brand b{background:linear-gradient(90deg,#fff,#f0abfc,#7dd3fc);-webkit-background-clip:text;background-clip:text;color:transparent}
.audit-live{display:inline-flex;gap:9px;align-items:center;font-size:13px;font-weight:800;color:#6ee7b7}
.audit-dot{width:9px;height:9px;border-radius:50%;background:#34d399;box-shadow:0 0 16px #34d399;animation:audit-pulse 2s infinite}
@keyframes audit-pulse{50%{opacity:.3;transform:scale(.78)}}
.audit-hero{display:grid;grid-template-columns:1.02fr 1.25fr;gap:clamp(26px,4vw,54px);align-items:center;padding:clamp(30px,5vw,56px) 0 26px}
.audit-handshake{display:flex;align-items:center;gap:14px;margin-bottom:20px}
.audit-hand{font-size:42px;display:inline-block;animation:audit-shake 1.15s ease-in-out 4;filter:drop-shadow(0 16px 30px rgba(251,191,36,.45))}
@keyframes audit-shake{0%,100%{transform:rotate(0)}20%{transform:rotate(-10deg) translateY(-7px)}40%{transform:rotate(9deg) translateY(5px)}60%{transform:rotate(-8deg) translateY(-5px)}80%{transform:rotate(7deg) translateY(3px)}}
.audit-handshake-word{font-size:15px;font-weight:900;letter-spacing:.34em;text-transform:uppercase;color:#6ee7b7}
.audit-kicker{letter-spacing:.30em;text-transform:uppercase;font-size:11px;color:#a5b4fc;font-weight:900}
.audit-ears{display:flex;gap:118px;margin:8px 0 -18px 30px;color:#f0abfc;font-size:28px;text-shadow:0 0 20px rgba(240,171,252,.9)}
.audit-shell h1{font-size:clamp(44px,6.4vw,78px);line-height:.98;margin:16px 0 18px;font-weight:950;background:linear-gradient(92deg,#fff 8%,#c7d2fe 48%,#f0abfc 78%,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent;text-wrap:balance}
.audit-whiskers{color:#a5b4fc;letter-spacing:.42em;margin:-4px 0 14px;opacity:.85}
.audit-lede{color:#d3d6f2;font-size:18px;max-width:560px}
.audit-lede strong{color:#fff}
.audit-badge{display:inline-flex;gap:9px;align-items:center;margin-top:24px;padding:10px 18px;border-radius:999px;border:1px solid rgba(52,211,153,.5);background:rgba(52,211,153,.12);color:#6ee7b7;font-weight:850;font-size:14px;box-shadow:0 12px 34px rgba(52,211,153,.14)}
.audit-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:28px;max-width:560px}
.audit-stat{background:rgba(13,15,38,.88);padding:16px;border-radius:20px 20px 20px 6px;border:1px solid var(--line);background:var(--glass);backdrop-filter:blur(14px)}
.audit-stat b{display:block;font-size:27px;line-height:1}.audit-stat span{font-size:12px;color:#c3c7ea;font-weight:750;letter-spacing:.05em;text-transform:uppercase}
.audit-video-card{position:relative;order:-1}
.audit-video{position:relative;border-radius:34px 34px 34px 10px;overflow:hidden;border:1px solid rgba(240,171,252,.55);box-shadow:0 34px 90px rgba(147,51,234,.45),0 8px 28px rgba(0,0,0,.5);background:#000 url(/audit/allergique-djcat-poster.jpg) center/cover;aspect-ratio:16/9;animation:audit-glow 5s ease-in-out infinite}
@keyframes audit-glow{50%{box-shadow:0 34px 110px rgba(220,38,38,.48),0 8px 28px rgba(0,0,0,.5)}}
.audit-video video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.audit-video-tag{position:absolute;left:16px;top:16px;z-index:2;padding:8px 14px;border-radius:999px;background:rgba(5,5,18,.66);border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(12px);font-weight:900;font-size:13px}
.audit-vinyl{position:absolute;right:-28px;bottom:-34px;width:92px;height:92px;border-radius:50%;background:repeating-radial-gradient(circle,#111 0 3px,#23233a 3px 5px);border:3px solid rgba(255,255,255,.18);box-shadow:0 22px 48px rgba(0,0,0,.55);animation:audit-spin 5.5s linear infinite;z-index:3}
.audit-vinyl:before{content:"";position:absolute;inset:27px;border-radius:50%;background:linear-gradient(135deg,#f0abfc,#dc2626)}
.audit-vinyl:after{content:"";position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px;border-radius:50%;background:#fff}
@keyframes audit-spin{to{transform:rotate(360deg)}}
.audit-video-note{color:#d6d9f5;font-size:15px;text-align:center;margin:20px 96px 0 0;font-size:14px}
.audit-scene{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:42px 0 8px}
.audit-scene-card{position:relative;overflow:hidden;min-height:150px;padding:20px;border-radius:26px 26px 26px 8px;border:1px solid var(--line);background:var(--glass);backdrop-filter:blur(14px)}
.audit-scene-card .big{font-size:52px;line-height:1;filter:drop-shadow(0 14px 24px rgba(0,0,0,.45))}
.audit-scene-card h3{margin:12px 0 2px;font-size:18px}.audit-scene-card p{margin:0;color:var(--mut);font-size:13px}
.audit-fire .big{animation:audit-flame 1.2s ease-in-out infinite alternate;transform-origin:50% 90%}
@keyframes audit-flame{to{transform:scale(1.14) rotate(-3deg)}}
.audit-fire{background:radial-gradient(220px 140px at 50% 115%,rgba(249,115,22,.55),transparent 70%),var(--glass)}
.audit-jungle{background:radial-gradient(240px 160px at 85% -10%,rgba(34,197,94,.42),transparent 70%),var(--glass)}
.audit-cake{background:radial-gradient(240px 160px at 15% -10%,rgba(240,171,252,.42),transparent 70%),var(--glass)}
.audit-dj{background:radial-gradient(240px 160px at 50% 115%,rgba(56,189,248,.42),transparent 70%),var(--glass)}
.audit-section-head{display:flex;align-items:end;justify-content:space-between;gap:18px;flex-wrap:wrap;margin:54px 0 18px}
.audit-section-head h2{font-size:clamp(30px,4vw,44px);line-height:1.05;margin:0;font-weight:950}
.audit-section-head p{color:var(--mut);margin:0;max-width:520px}
.audit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:15px}
.audit-card{background:var(--glass);border:1px solid var(--line);box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 20px 46px rgba(0,0,0,.34);border-radius:26px 26px 26px 8px;padding:22px;backdrop-filter:blur(14px);transition:transform .25s,border-color .25s}
.audit-card:hover{transform:translateY(-5px);border-color:rgba(165,180,252,.65)}
.audit-icon{font-size:29px}
.audit-label{color:#aab0d6;font-size:12px;font-weight:850;letter-spacing:.07em;text-transform:uppercase;margin-top:13px}
.audit-value{font-size:30px;font-weight:950;margin:4px 0;line-height:1.12}
.audit-value.off{color:#34d399}.audit-value.none{color:#38bdf8}.audit-value.warn{color:#fbbf24}.audit-value.info{color:#f0abfc}
.audit-note{color:#9aa1c7;font-size:14px}
@keyframes audit-flash{0%,100%{opacity:1;color:#fde68a;text-shadow:0 0 20px rgba(251,191,36,.95)}50%{opacity:.22;color:#fff;text-shadow:none}}
.audit-flash{font-size:19px;font-weight:950;letter-spacing:.13em;animation:audit-flash 1.05s steps(1) infinite}
.audit-panel{background:var(--glass);box-shadow:inset 0 1px 0 rgba(255,255,255,.13),0 26px 64px rgba(0,0,0,.38);border:1px solid var(--line);border-radius:32px 32px 32px 10px;padding:clamp(22px,3.4vw,36px);margin:26px 0;backdrop-filter:blur(14px)}
.audit-panel h2{margin:0 0 8px;font-size:clamp(26px,3.4vw,36px);line-height:1.1}
.audit-muted{color:var(--mut)}
.audit-alarm{border-color:rgba(248,113,113,.55);background:linear-gradient(160deg,rgba(220,38,38,.18),rgba(255,255,255,.04))}
.audit-alarm h2{color:#fca5a5}.audit-alarm li{margin:11px 0}.audit-alarm strong{color:#fecaca}
.audit-mapbox{position:relative;margin-top:18px;border-radius:26px;overflow:hidden;border:1px solid rgba(165,180,252,.4);box-shadow:0 24px 60px rgba(0,0,0,.4)}
.audit-map{border:0;width:100%;height:440px;display:block;filter:saturate(.88) hue-rotate(8deg)}
.audit-map-pin{position:absolute;transform:translate(-50%,-100%);text-align:center;pointer-events:none;filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}
.audit-map-pin span{display:inline-block;max-width:190px;padding:6px 12px;border-radius:999px;background:rgba(8,8,28,.82);border:1px solid rgba(240,171,252,.65);backdrop-filter:blur(10px);font-size:12px;font-weight:900;line-height:1.25}
.audit-map-pin i{display:block;font-style:normal;font-size:27px;line-height:1.15;animation:audit-bob 2.4s ease-in-out infinite}
@keyframes audit-bob{50%{transform:translateY(-6px)}}
.audit-pins{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin:16px 0 0}
.audit-pins li{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:15px 17px}
.audit-pin-label{font-weight:900;color:#fff}
.audit-channel{display:inline-flex;align-items:center;gap:10px;margin-top:16px;padding:15px 24px;border-radius:999px;background:linear-gradient(90deg,#dc2626,#9333ea);color:#fff;font-weight:900;text-decoration:none;box-shadow:0 14px 38px rgba(220,38,38,.38);transition:transform .2s}
.audit-channel:hover{transform:translateY(-2px) scale(1.02)}
.audit-paws{font-size:16px;letter-spacing:.7em;opacity:.55;margin-top:24px;text-align:center;transform:rotate(-3deg)}
@keyframes audit-drift{from{transform:translateX(-14%) rotate(-4deg)}to{transform:translateX(112vw) translateY(-52px) rotate(4deg)}}
@keyframes audit-drift-left{from{transform:translateX(112vw) rotate(4deg)}to{transform:translateX(-34%) translateY(46px) rotate(-4deg)}}
.audit-word{position:fixed;left:0;z-index:1;pointer-events:none;opacity:.065;font-weight:950;white-space:nowrap;animation:audit-drift linear infinite;text-shadow:0 0 34px rgba(124,58,237,.65)}
.audit-word-right{color:#fca5a5}.audit-word-left{animation-name:audit-drift-left;color:#6ee7b7;opacity:.085}
@keyframes audit-rise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.audit-wrap>*{animation:audit-rise .85s cubic-bezier(.2,.8,.2,1) both}
.audit-wrap>*:nth-child(2){animation-delay:.08s}.audit-wrap>*:nth-child(3){animation-delay:.16s}.audit-wrap>*:nth-child(4){animation-delay:.24s}.audit-wrap>*:nth-child(5){animation-delay:.32s}
@media (max-width:900px){.audit-hero{grid-template-columns:1fr}.audit-scene{grid-template-columns:1fr 1fr}.audit-map{height:380px}.audit-map-pin span{max-width:132px;font-size:11px}}
@media (max-width:560px){.audit-word{opacity:.035}.audit-word:nth-child(3n){display:none}.audit-grid{grid-template-columns:1fr 1fr;gap:11px}.audit-card{padding:16px}.audit-value{font-size:22px}.audit-flash{font-size:14px}.audit-ears{gap:72px;margin-left:16px}.audit-stats{grid-template-columns:repeat(3,1fr);gap:8px}.audit-stat{padding:12px}.audit-stat b{font-size:21px}.audit-vinyl{width:86px;height:86px;right:-12px;bottom:-24px}.audit-vinyl:before{inset:25px}.audit-video-note{margin-right:54px}.audit-scene-card{min-height:132px;padding:16px}.audit-scene-card .big{font-size:42px}.audit-map{height:330px}.audit-map-pin:nth-child(3),.audit-map-pin:nth-child(6){display:none}}
@media (max-width:390px){.audit-grid{grid-template-columns:1fr}.audit-scene{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.audit-word,.audit-dot,.audit-wrap>*,.audit-video,.audit-flash,.audit-hand,.audit-vinyl,.audit-fire .big,.audit-map-pin i,.audit-bg:after{animation:none}.audit-flash{opacity:1;color:#fde68a}.audit-card,.audit-channel{transition:none}}
`

export default function AuditPage() {
  return (
    <main className="audit-shell" lang="fr">
      <style>{css}</style>
      <div className="audit-bg" aria-hidden="true" />
      {wordsRight.map((word, i) => (
        <span key={`r-${word}-${i}`} className="audit-word audit-word-right" aria-hidden="true"
          style={{ top: `${5 + i * 10}%`, fontSize: 25 + (i % 4) * 9, animationDuration: `${24 + i * 5}s`, animationDelay: `${-i * 5}s` }}>
          {word}
        </span>
      ))}
      {wordsLeft.map((word, i) => (
        <span key={`l-${word}-${i}`} className="audit-word audit-word-left" aria-hidden="true"
          style={{ top: `${9 + i * 10}%`, fontSize: 27 + (i % 3) * 10, animationDuration: `${28 + i * 6}s`, animationDelay: `${-i * 7}s` }}>
          {word}
        </span>
      ))}

      <div className="audit-wrap">
        <header className="audit-top">
          <div className="audit-brand">🐱 <b>Audit réseau maison</b> · respire</div>
          <div className="audit-live"><span className="audit-dot" /> Verrouillé · 14 décembre 2026</div>
        </header>

        <section className="audit-hero">
          <div>
            <div className="audit-handshake" aria-hidden="true">
              <span className="audit-hand">🤝</span>
              <span className="audit-handshake-word">respire · respect</span>
            </div>
            <div className="audit-kicker">🐾 Miaou miaou · allergique aux chats, DJ Cat quand même 🐾</div>
            <div className="audit-ears" aria-hidden="true"><span>▲</span><span>▲</span></div>
            <h1>Audit réseau maison</h1>
            <div className="audit-whiskers" aria-hidden="true">〰 〰 〰 &nbsp;·&nbsp; 〰 〰 〰</div>
            <p className="audit-lede">
              Statut expurgé seulement, rafraîchi depuis un audit privé gardé en sécurité et mis à jour chaque jour.
              <strong> Aucune adresse privée, aucun identifiant d’appareil, aucun nom de réseau, aucun mot de passe</strong> —
              juste le statut général et la localisation approximative. Respire, tout est sous contrôle.
            </p>
            <div className="audit-badge">
              <span className="audit-dot" /> Aucun relais · aucun port ouvert · respect is mutual
            </div>
            <div className="audit-stats" aria-label="Résumé">
              <div className="audit-stat"><b>3</b><span>appareils connectés</span></div>
              <div className="audit-stat"><b>0</b><span>port ouvert</span></div>
              <div className="audit-stat"><b>0</b><span>relais trouvé</span></div>
            </div>
          </div>

          <div className="audit-video-card">
            <div className="audit-video">
              <div className="audit-video-tag">🐱 DJ Fat Cat · allergique aux chats</div>
              <iframe
                title="DJ Fat Cat — je suis allergique aux chats, La Vermine de Québec"
                src="https://www.youtube-nocookie.com/embed/7visjlbzH9k?autoplay=1&mute=1&loop=1&playlist=7visjlbzH9k&playsinline=1&rel=0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
              />
            </div>
            <div className="audit-vinyl" aria-hidden="true" />
            <p className="audit-video-note">
              🎧 DJ Fat Cat, foyer, gâteau, jungle et vinyles. Touche le vidéo pour le son, touche n’importe où pour le miaou. Respire.
            </p>
          </div>
        </section>

        <section className="audit-scene" aria-label="Ambiance">
          <article className="audit-scene-card audit-fire"><div className="big" aria-hidden="true">🔥</div><h3>Foyer</h3><p>Chaud, calme, respire.</p></article>
          <article className="audit-scene-card audit-cake"><div className="big" aria-hidden="true">🎂</div><h3>Gâteau de fête</h3><p>On célèbre un réseau propre.</p></article>
          <article className="audit-scene-card audit-jungle"><div className="big" aria-hidden="true">🌴</div><h3>Jungle</h3><p>Un deuxième pas, en douceur.</p></article>
          <article className="audit-scene-card audit-dj"><div className="big" aria-hidden="true">🎧</div><h3>Vinyles DJ</h3><p>Le beat tourne, miaou miaou.</p></article>
        </section>

        <div className="audit-section-head">
          <h2>Le statut, en un coup d’œil</h2>
          <p>Vérifié live le 14 décembre 2026. Les détails privés restent dans l’audit privé, jamais ici.</p>
        </div>
        <section className="audit-grid" aria-label="Statut de l’audit">
          {cards.map((c) => (
            <article key={c.label} className="audit-card">
              <div className="audit-icon" aria-hidden="true">{c.icon}</div>
              <div className={c.flash ? 'audit-label audit-flash' : 'audit-label'}>{c.flash ? `⚡ ${c.label} ⚡` : c.label}</div>
              <div className={`audit-value ${c.tone}`}>{c.value}</div>
              <div className="audit-note">{c.note}</div>
            </article>
          ))}
        </section>

        <section className="audit-panel audit-alarm" aria-label="Trous et alarmes">
          <h2>🔴 Surveillance trous &amp; alarmes</h2>
          <p className="audit-muted">Statut seulement — les détails restent dans l’audit privé. Respire.</p>
          <ul>
            {alarms.map(([label, note]) => (
              <li key={label}><strong>🚨 {label}</strong> — {note}</li>
            ))}
          </ul>
        </section>

        <section className="audit-panel" aria-label="Localisation approximative">
          <h2>📍 Localisation approximative</h2>
          <p className="audit-muted">Région de Québec, Bell — ville/région seulement, jamais une adresse exacte. Chaque patte a sa description.</p>
          <div className="audit-mapbox">
            <iframe
              title="Carte localisation approximative — région de Québec"
              src="https://www.google.com/maps?q=Qu%C3%A9bec%20City%2C%20QC&z=9&output=embed"
              className="audit-map"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            {pins.map((pin) => (
              <div key={pin.label} className="audit-map-pin" style={{ left: pin.x, top: pin.y }} aria-hidden="true">
                <span>{pin.label}</span><i>🐾</i>
              </div>
            ))}
          </div>
          <ul className="audit-pins">
            {pins.map((pin) => (
              <li key={pin.label}>
                <div className="audit-pin-label">{pin.label}</div>
                <div className="audit-note">{pin.note}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className="audit-panel" aria-label="La Vermine de Québec">
          <h2>🐱 La Vermine de Québec</h2>
          <p className="audit-muted">Miaou miaou — la chaîne, juste ici. Respire, respect is mutual.</p>
          <a className="audit-channel" href="https://www.youtube.com/channel/UCb6bB-dy9iYmYFef1OrjPmw">
            ▶ youtube.com/@LaVermineDeQuebec
          </a>
          <div><MeowBackground /></div>
          <p className="audit-note" style={{ marginTop: 18 }}>
            🔒 Vie privée : les visites de cette page sont journalisées côté serveur pour l’audit de sécurité
            (heure, adresse IP, ville/pays/fournisseur approximatifs, navigateur). La liste est privée et jamais montrée publiquement. Respire.
          </p>
          <div className="audit-paws" aria-hidden="true">🐾 🐾 🐾 🐾 🐾 🐾 🐾</div>
        </section>
      </div>
    </main>
  )
}
