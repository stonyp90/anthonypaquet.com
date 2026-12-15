import type { Metadata } from 'next'

// Page éducative générique. Aucun nom, aucun détail privé, aucune accusation.
// Le but est simple. Que rien de grave n’arrive et que personne ne soit blessé.
export const metadata: Metadata = {
  title: 'Reconnaître le pattern et se protéger',
  description:
    'Page éducative en français sur la pression répétée, la provocation, la réaction isolée et le renversement des rôles. Signes, documentation et ressources au Québec. Respire.',
  alternates: {
    canonical: 'https://www.anthonypaquet.com/pattern/',
    languages: { 'fr-CA': 'https://www.anthonypaquet.com/pattern/' },
  },
}

const steps = [
  {
    icon: '🌊',
    title: 'Pression et peur répétées',
    text: 'Des messages insistants, des reproches qui reviennent, des menaces voilées, de la surveillance ou des échéances imposées. Pris un par un, chaque geste peut sembler petit. Répétés, ils installent la peur et l’épuisement.',
  },
  {
    icon: '🎣',
    title: 'Provocation',
    text: 'La pression monte jusqu’à obtenir une réaction. Une remarque ciblée, un refus de laisser la conversation se calmer, un sujet sensible ramené au pire moment. La personne visée finit par craquer.',
  },
  {
    icon: '📸',
    title: 'Réaction isolée',
    text: 'Un cri, un message écrit à chaud ou une porte claquée est ensuite montré seul, sans ce qui l’a précédé. Sortie de son contexte, la réaction a l’air d’être tout le problème.',
  },
  {
    icon: '🔄',
    title: 'Renversement des rôles',
    text: 'On appelle souvent ce renversement DARVO. Nier ce qui s’est passé, attaquer la personne qui le soulève, puis inverser les rôles de victime et d’agresseur. La chronologie complète disparaît et le doute s’installe.',
  },
]

const signs = [
  'Tu marches sur des œufs avant de parler ou de répondre.',
  'Tu doutes de ta mémoire après chaque échange difficile.',
  'Tu t’isoles pour éviter les questions et les reproches.',
  'Tu prépares tes réponses comme un interrogatoire.',
  'La peur monte avant les rencontres, même ordinaires.',
  'Chaque réaction de ta part est conservée, jamais le contexte.',
  'Tu te sens coupable de poser une limite simple.',
  'Le calme revient seulement quand tu cèdes.',
]

const documentItems = [
  {
    title: 'La chronologie complète',
    text: 'Note la date, l’heure, le lieu et l’ordre des faits. Ce qui s’est passé avant, pendant et après. Des faits courts et précis valent mieux qu’un long récit écrit sous le coup de l’émotion.',
  },
  {
    title: 'Les preuves originales',
    text: 'Garde les messages, courriels et fichiers originaux sans les modifier. Une capture aide, mais l’original avec son contexte complet aide davantage. Conserve une copie dans un endroit sûr et séparé.',
  },
  {
    title: 'Les témoins',
    text: 'Note qui était présent et ce que chaque personne a vu ou entendu directement. Sans demander à qui que ce soit de prendre parti. Un témoin décrit des faits, il ne tranche pas.',
  },
  {
    title: 'Les effets concrets',
    text: 'Note aussi les effets réels. Sommeil, travail, déplacements évités, rendez-vous manqués, peur de rentrer à la maison. Ces effets font partie de la chronologie.',
  },
]

const protectItems = [
  {
    title: 'Créer de la distance',
    text: 'Ralentis les échanges. Réponds à froid, par écrit, en phrases courtes et factuelles. Évite les rencontres seul à seul quand la tension monte et choisis des lieux neutres ou la présence d’un tiers.',
  },
  {
    title: 'Ne pas alimenter le cycle',
    text: 'Ne publie rien pour te défendre et ne confronte personne avec tes preuves. La documentation sert à te protéger et à aider les professionnels, pas à gagner un débat public.',
  },
  {
    title: 'Sécuriser ton quotidien',
    text: 'Revois tes mots de passe, tes partages de localisation et les accès à tes comptes et à ton domicile. Dis à une personne de confiance où tu es quand une rencontre t’inquiète.',
  },
  {
    title: 'Demander de l’aide tôt',
    text: 'Tu n’as pas à attendre que ce soit grave. Un organisme d’aide, la police ou un avocat peut expliquer les options avant que la situation dégénère.',
  },
]

const quebecItems = [
  {
    title: 'Danger immédiat',
    text: 'Si quelqu’un peut être blessé maintenant, appelle le 911. Ta sécurité et celle des autres passent avant toute explication.',
  },
  {
    title: 'Police',
    text: 'Tu peux signaler les faits à ton service de police local et demander le numéro d’événement ou de dossier. Garde ce numéro avec ta chronologie et note la date de chaque démarche.',
  },
  {
    title: 'CAVAC',
    text: 'Le Centre d’aide aux victimes d’actes criminels offre écoute, information sur les droits et les recours, et accompagnement dans les démarches. C’est gratuit et confidentiel.',
  },
  {
    title: 'Avocat et ordonnances de protection',
    text: 'Un avocat peut expliquer les mesures possibles au Québec selon ta situation, comme un engagement de ne pas troubler la paix, des conditions imposées par un tribunal ou une ordonnance de protection. L’aide juridique peut être une porte d’entrée si tes moyens sont limités.',
  },
]

const resources = [
  { number: '911', label: 'Danger immédiat', note: 'Urgence, police, ambulance', href: 'tel:911' },
  { number: '988', label: 'Pensées suicidaires', note: 'Appel ou texto, partout au Canada', href: 'tel:988' },
  { number: '811', label: 'Option 2 au Québec', note: 'Soutien psychosocial, jour et nuit', href: 'tel:811' },
  {
    number: '1 866 532-2822',
    label: 'CAVAC',
    note: 'Aide aux victimes d’actes criminels',
    href: 'tel:+18665322822',
  },
]

const css = `
.pattern-shell{--ink:#f4f6ff;--mut:#c6cbe8;--dim:#a7add6;--line:rgba(255,255,255,.14);--glass:linear-gradient(155deg,rgba(255,255,255,.09),rgba(255,255,255,.03));position:relative;min-height:100vh;color:var(--ink);font-family:Inter,ui-sans-system,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.01em;line-height:1.65;padding:28px clamp(16px,4vw,40px) 90px;overflow:hidden;background:#060a18}
.pattern-bg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(950px 600px at 88% -8%,rgba(20,184,166,.30),transparent 62%),radial-gradient(860px 560px at -12% 24%,rgba(14,165,233,.26),transparent 60%),radial-gradient(720px 500px at 55% 108%,rgba(249,115,22,.16),transparent 62%),linear-gradient(165deg,#060a18,#0a1028 55%,#0b1a1e)}
.pattern-bg:before{content:"";position:absolute;inset:0;opacity:.45;background-image:radial-gradient(rgba(255,255,255,.14) 1px,transparent 1px);background-size:26px 26px;mask-image:linear-gradient(180deg,black,transparent 70%)}
.pattern-wrap{position:relative;z-index:2;max-width:1080px;margin:0 auto}
.pattern-top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 18px;border:1px solid var(--line);border-radius:999px;background:rgba(8,12,30,.55);backdrop-filter:blur(18px);box-shadow:0 18px 50px rgba(0,0,0,.35)}
.pattern-brand{font-weight:900;letter-spacing:.02em}
.pattern-brand b{background:linear-gradient(90deg,#fff,#5eead4,#7dd3fc);-webkit-background-clip:text;background-clip:text;color:transparent}
.pattern-live{display:inline-flex;gap:9px;align-items:center;font-size:13px;font-weight:800;color:#6ee7b7}
.pattern-dot{width:9px;height:9px;border-radius:50%;background:#34d399;box-shadow:0 0 16px #34d399;animation:pattern-pulse 2.4s infinite}
@keyframes pattern-pulse{50%{opacity:.35;transform:scale(.8)}}
.pattern-hero{padding:clamp(36px,6vw,64px) 0 10px;max-width:820px}
.pattern-kicker{letter-spacing:.28em;text-transform:uppercase;font-size:11px;color:#5eead4;font-weight:900}
.pattern-shell h1{font-size:clamp(40px,6vw,70px);line-height:1.02;margin:16px 0 18px;font-weight:950;background:linear-gradient(92deg,#fff 8%,#bae6fd 52%,#5eead4 82%,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent;text-wrap:balance}
.pattern-lede{color:#dbe0f6;font-size:18px;max-width:700px;margin:0}
.pattern-lede strong{color:#fff}
.pattern-badge{display:inline-flex;gap:9px;align-items:center;margin-top:24px;padding:10px 18px;border-radius:999px;border:1px solid rgba(52,211,153,.5);background:rgba(52,211,153,.12);color:#6ee7b7;font-weight:850;font-size:14px}
.pattern-section{margin-top:52px}
.pattern-section h2{font-size:clamp(28px,3.8vw,40px);line-height:1.1;margin:0 0 10px;font-weight:950}
.pattern-intro{color:var(--mut);max-width:720px;margin:0 0 22px}
.pattern-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:15px}
.pattern-card{background:var(--glass);border:1px solid var(--line);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 20px 46px rgba(0,0,0,.32);border-radius:26px 26px 26px 8px;padding:22px;backdrop-filter:blur(14px)}
.pattern-step-num{color:#5eead4;font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase}
.pattern-icon{font-size:30px;line-height:1.2;margin:8px 0 4px}
.pattern-card h3{margin:6px 0 8px;font-size:19px;line-height:1.3}
.pattern-card p{margin:0;color:var(--mut);font-size:15px}
.pattern-panel{background:var(--glass);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 26px 64px rgba(0,0,0,.36);border:1px solid var(--line);border-radius:32px 32px 32px 10px;padding:clamp(22px,3.4vw,36px);backdrop-filter:blur(14px)}
.pattern-signs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.pattern-signs li{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:14px 16px 14px 42px;position:relative;color:#e6e9fb}
.pattern-signs li:before{content:"○";position:absolute;left:16px;color:#5eead4;font-weight:900}
.pattern-note{color:var(--mut);margin:18px 0 0;max-width:760px}
.pattern-note strong{color:#fff}
.pattern-two{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.pattern-resources{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:15px}
.pattern-resource{display:block;text-decoration:none;color:var(--ink);background:linear-gradient(160deg,rgba(20,184,166,.18),rgba(255,255,255,.04));border:1px solid rgba(94,234,212,.45);border-radius:26px 26px 26px 8px;padding:22px;box-shadow:0 20px 46px rgba(0,0,0,.32);transition:transform .2s,border-color .2s}
.pattern-resource:hover{transform:translateY(-4px);border-color:rgba(94,234,212,.85)}
.pattern-resource:focus-visible,.pattern-shell a:focus-visible{outline:3px solid #5eead4;outline-offset:3px}
.pattern-resource .num{display:block;font-size:30px;font-weight:950;line-height:1.15;color:#fff}
.pattern-resource .lab{display:block;font-weight:850;margin-top:6px}
.pattern-resource .note{display:block;color:var(--mut);font-size:14px;margin-top:2px}
.pattern-limits{border-color:rgba(251,191,36,.45);background:linear-gradient(160deg,rgba(251,191,36,.12),rgba(255,255,255,.04))}
.pattern-limits h2{color:#fde68a}
.pattern-limits p{color:#e8e4cf;margin:0 0 12px;max-width:780px}
.pattern-limits p:last-child{margin-bottom:0}
.pattern-footer{margin-top:56px;text-align:center;color:var(--dim)}
.pattern-vinyl{display:inline-block;width:54px;height:54px;border-radius:50%;background:repeating-radial-gradient(circle,#111 0 3px,#23233a 3px 5px);border:3px solid rgba(255,255,255,.18);box-shadow:0 16px 36px rgba(0,0,0,.5);animation:pattern-spin 7s linear infinite;position:relative;vertical-align:middle}
.pattern-vinyl:before{content:"";position:absolute;inset:15px;border-radius:50%;background:linear-gradient(135deg,#5eead4,#0ea5e9)}
.pattern-vinyl:after{content:"";position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:#fff}
@keyframes pattern-spin{to{transform:rotate(360deg)}}
.pattern-footer p{margin:14px auto 0;max-width:560px}
@keyframes pattern-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
.pattern-wrap>*{animation:pattern-rise .8s cubic-bezier(.2,.8,.2,1) both}
.pattern-wrap>*:nth-child(2){animation-delay:.07s}.pattern-wrap>*:nth-child(3){animation-delay:.14s}.pattern-wrap>*:nth-child(4){animation-delay:.21s}
@media (max-width:760px){.pattern-two{grid-template-columns:1fr}.pattern-lede{font-size:17px}}
@media (max-width:420px){.pattern-grid,.pattern-resources,.pattern-signs{grid-template-columns:1fr}.pattern-resource .num{font-size:26px}}
@media (prefers-reduced-motion:reduce){.pattern-dot,.pattern-vinyl,.pattern-wrap>*{animation:none}.pattern-resource{transition:none}}
`

export default function PatternPage() {
  return (
    <main className="pattern-shell" lang="fr">
      <style>{css}</style>
      <div className="pattern-bg" aria-hidden="true" />
      <div className="pattern-wrap">
        <header className="pattern-top">
          <div className="pattern-brand">
            🐾 <b>Reconnaître le pattern</b> · respire
          </div>
          <div className="pattern-live">
            <span className="pattern-dot" /> Page éducative · aucun nom · aucune accusation
          </div>
        </header>

        <section className="pattern-hero">
          <div className="pattern-kicker">Respire · respect · sécurité pour tout le monde</div>
          <h1>Quand la réaction devient le problème</h1>
          <p className="pattern-lede">
            Il arrive qu’une pression répétée pousse une personne à réagir, puis que cette réaction,
            montrée seule, serve à renverser les rôles. Cette page explique ce mécanisme avec
            bienveillance, sans méchanceté et sans viser qui que ce soit.{' '}
            <strong>Le but est que rien de grave n’arrive et que personne ne soit blessé.</strong>
          </p>
          <div className="pattern-badge">
            <span className="pattern-dot" /> Comprendre le cycle aide à le désamorcer
          </div>
        </section>

        <section className="pattern-section" aria-labelledby="pattern-cycle">
          <h2 id="pattern-cycle">Le cycle en quatre temps</h2>
          <p className="pattern-intro">
            Un désaccord ou une mauvaise journée ne font pas un pattern. Ce qui compte, c’est la
            répétition, la peur qui s’installe et le déséquilibre qui grandit avec le temps.
          </p>
          <div className="pattern-grid">
            {steps.map((step, index) => (
              <article className="pattern-card" key={step.title}>
                <div className="pattern-step-num">Temps {index + 1}</div>
                <div className="pattern-icon" aria-hidden="true">
                  {step.icon}
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
          <p className="pattern-note">
            Nommer un mécanisme n’est pas poser un diagnostic sur une personne. C’est décrire une
            suite de comportements pour mieux s’en protéger, des deux côtés.
          </p>
        </section>

        <section className="pattern-section" aria-labelledby="pattern-signes">
          <h2 id="pattern-signes">Signes à observer doucement</h2>
          <p className="pattern-intro">
            Ces signes ne prouvent rien à eux seuls. Ils invitent à prendre du recul, à en parler à
            une personne de confiance et à regarder la chronologie complète plutôt qu’un seul moment.
          </p>
          <div className="pattern-panel">
            <ul className="pattern-signs">
              {signs.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="pattern-section" aria-labelledby="pattern-documenter">
          <h2 id="pattern-documenter">Quoi documenter</h2>
          <p className="pattern-intro">
            Documenter calmement protège tout le monde. Les faits complets évitent les malentendus,
            les accusations injustes et les réactions isolées sorties de leur contexte.
          </p>
          <div className="pattern-grid">
            {documentItems.map((item) => (
              <article className="pattern-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="pattern-section" aria-labelledby="pattern-proteger">
          <h2 id="pattern-proteger">Se protéger sans escalader</h2>
          <p className="pattern-intro">
            La protection la plus efficace est souvent la plus calme. Distance, écrits factuels,
            preuves originales et aide professionnelle valent mieux qu’une confrontation.
          </p>
          <div className="pattern-two">
            {protectItems.map((item) => (
              <article className="pattern-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
          <p className="pattern-note">
            <strong>Et si tu te reconnais dans la pression plutôt que dans la réaction.</strong>{' '}
            Ça peut arriver et ça se travaille sans honte. Prends une pause avant d’écrire, laisse
            l’autre personne respirer et demande de l’aide au 811 option 2. Reconnaître le cycle
            est déjà une façon de protéger les gens qu’on aime.
          </p>
        </section>

        <section className="pattern-section" aria-labelledby="pattern-quebec">
          <h2 id="pattern-quebec">Quoi faire au Québec</h2>
          <p className="pattern-intro">
            Tu n’as pas à porter ça seul. Voici les portes d’entrée les plus utiles, de l’urgence
            immédiate à l’accompagnement dans la durée.
          </p>
          <div className="pattern-two">
            {quebecItems.map((item) => (
              <article className="pattern-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="pattern-section" aria-labelledby="pattern-ressources">
          <h2 id="pattern-ressources">Ressources à garder sous la main</h2>
          <p className="pattern-intro">
            Touche un numéro pour appeler. En danger immédiat, le 911 reste toujours le premier
            réflexe.
          </p>
          <div className="pattern-resources">
            {resources.map((resource) => (
              <a
                className="pattern-resource"
                href={resource.href}
                key={resource.number}
                aria-label={`Appeler le ${resource.number}, ${resource.label}`}
              >
                <span className="num">{resource.number}</span>
                <span className="lab">{resource.label}</span>
                <span className="note">{resource.note}</span>
              </a>
            ))}
          </div>
        </section>

        <section className="pattern-section pattern-panel pattern-limits" aria-labelledby="pattern-limites">
          <h2 id="pattern-limites">Les limites de cette page</h2>
          <p>
            Cette page offre de l’information générale et éducative. Elle ne remplace ni un avis
            juridique, ni un avis médical, ni un avis psychologique.
          </p>
          <p>
            Elle ne pose aucun diagnostic et ne porte aucune accusation contre qui que ce soit.
            Chaque situation est unique et mérite d’être écoutée par des professionnels qui
            connaissent les faits complets.
          </p>
          <p>
            Si tu crains pour ta sécurité ou celle d’une autre personne, appelle le 911. Si les
            pensées deviennent trop lourdes, appelle ou texte le 988.
          </p>
        </section>

        <footer className="pattern-footer">
          <span className="pattern-vinyl" aria-hidden="true" />
          <p>
            🐱 DJ Cat baisse le volume. Respire. Personne n’a besoin d’être blessé pour que la
            vérité complète soit entendue.
          </p>
        </footer>
      </div>
    </main>
  )
}
