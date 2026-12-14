'use client'

import { useMemo, useState } from 'react'

// Section pins de /audit — à copier dans app/(en)/audit/pins.tsx au déploiement,
// avec les données expurgées embarquées (import du JSON, jamais un fetch public) :
//   import AuditPins from './pins'
//   import pinsData from './pins-data.json'
//   <AuditPins pins={pinsData} />
// Sécurité : liste blanche de champs seulement. Adresse exacte, MAC, IP privée,
// SSID et topologie ne sont jamais lus ni affichés. Coordonnées arrondies à
// 2 décimales (~1 km) avant tout lien Google Maps. Français seulement, noindex
// porté par les métadonnées de la page, aucun lien vers l’accueil.

type Pin = {
  id: string
  label: string
  protocol: string
  description: string
  status: string
  firstSeen: string
  lastSeen: string
  count?: number
  area: string
  typeConnexion: string
  nature: string
  preuves: string
  rayonKm?: number
  gpsProuve: boolean | null
  methodeLocalisation: string
  confianceLocalisation: string
  niveauLocalisation?: number
  coords: { lat: number; lng: number } | null
  x?: number
  y?: number
  kind: 'wifi' | 'autre'
  flash: boolean
  pos: { x: number; y: number }
  dx: number
  dy: number
}

const FALLBACK_PINS: unknown = [
  { label: '🏠 Réseau maison', protocol: 'Réseau maison', status: 'Verrouillé',
    description: 'Point approximatif, région de Québec. Respire.',
    area: 'Région de Québec, QC', x: 50, y: 46 },
  { label: '💻 Ordi · 1 connecté', protocol: 'Appareil connecté', status: 'Connecté',
    description: 'À la maison, localisation approximative seulement.', area: 'Région de Québec, QC', x: 30, y: 30 },
  { label: '📱 Téléphone · 1 connecté', protocol: 'Appareil connecté', status: 'Connecté',
    description: 'À la maison, localisation approximative seulement.', area: 'Région de Québec, QC', x: 70, y: 28 },
  { label: '📺 TV · 1 connectée', protocol: 'Appareil connecté', status: 'Connectée',
    description: 'À la maison, localisation approximative seulement.', area: 'Région de Québec, QC', x: 66, y: 66 },
  { label: '📱 Déjà connectés avant', protocol: 'Appareils déjà vus', status: 'Pas connectés là',
    description: 'Pas connectés là — compte générique seulement.', area: 'Région de Québec, QC', x: 28, y: 68 },
]

const MAC_RE = /\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi
const PRIV_IP_RE = /\b(?:10|127|169\.254|172\.(?:1[6-9]|2\d|3[01])|192\.168)(?:\.\d{1,3}){2,3}\b/g
const LONG_HEX_RE = /\b[0-9a-f]{24,}\b/gi

function scrub(v: unknown, max = 600): string {
  if (v === null || v === undefined) return ''
  return String(v)
    .replace(MAC_RE, '[retiré]')
    .replace(PRIV_IP_RE, '[retiré]')
    .replace(LONG_HEX_RE, '[retiré]')
    .trim()
    .slice(0, max)
}

function pick(o: Record<string, unknown>, keys: string[]): unknown {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k]
  return undefined
}

function num(v: unknown): number | undefined {
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

const STATUTS: Record<string, string> = {
  'connecte_2026-12-14': 'Connecté le 14 déc. 2026',
  deconnecte_connu: 'Déconnecté, connu',
  deconnecte_connu_dates_inconnues: 'Déconnecté, connu, dates inconnues',
  jamais_connecte: 'Jamais connecté',
  trace_historique_regroupee: 'Trace historique regroupée',
  'ferme_verifie_2026-12-14': 'Fermé, vérifié le 14 déc. 2026',
  'actif_dernier_releve_2026-12-11': 'Actif au dernier relevé, 11 déc. 2026',
  actif_normal_fournisseur: 'Actif, normal, fournisseur',
  'historique_dernier_forward_retire_2026-12-14': 'Historique, dernier forward retiré le 14 déc. 2026',
  mesure_seulement: 'Mesure seulement',
  historique: 'Historique',
  historique_partiellement_resolu: 'Historique, partiellement résolu',
  ferme_ou_jamais_utilise: 'Fermé ou jamais utilisé',
  aucun_appareil: 'Aucun appareil',
  historique_emplacement_inconnu: 'Historique, emplacement inconnu',
}

function humanStatus(s: string): string {
  return STATUTS[s] ?? s.replace(/_/g, ' ')
}

function joinList(v: unknown, max = 400): string {
  if (Array.isArray(v)) return v.map((x) => scrub(x, 120)).filter(Boolean).join(' · ').slice(0, max)
  return scrub(v, max)
}

function coordsOf(o: Record<string, unknown>): Pin['coords'] {
  const c = pick(o, ['coords', 'position', 'position_approx', 'coordinates', 'geo'])
  let lat = num(pick(o, ['lat', 'latitude']))
  let lng = num(pick(o, ['lng', 'lon', 'longitude']))
  if (Array.isArray(c) && c.length >= 2) {
    lng = num(c[0]); lat = num(c[1]) // GeoJSON [lng, lat]
  } else if (c && typeof c === 'object') {
    const co = c as Record<string, unknown>
    lat ??= num(pick(co, ['lat', 'latitude']))
    lng ??= num(pick(co, ['lng', 'lon', 'longitude']))
  }
  if (lat === undefined || lng === undefined || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 }
}

export function normalizePins(raw: unknown): Pin[] {
  const arr: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? ((raw as Record<string, unknown>).pins as unknown[]) ??
        ((raw as Record<string, unknown>).items as unknown[]) ??
        ((raw as Record<string, unknown>).data as unknown[]) ??
        []
      : []
  if (!Array.isArray(arr)) return []
  const pins = arr
    .filter((o): o is Record<string, unknown> => !!o && typeof o === 'object')
    .map((o, i): Pin => {
      const protocol = joinList(pick(o, ['protocoles_prouves', 'protocoles', 'protocol', 'protocole', 'type']), 300)
      const categorie = scrub(pick(o, ['categorie', 'category']), 40).toLowerCase()
      const cat = `${protocol} ${categorie}`.toLowerCase()
      const posApprox =
        o.position_approx && typeof o.position_approx === 'object'
          ? (o.position_approx as Record<string, unknown>)
          : {}
      const description = [
        scrub(pick(o, ['description_fr', 'description', 'detail', 'details', 'note', 'notes', 'resume']), 1400),
        scrub(pick(o, ['periode_note_fr']), 600),
      ]
        .filter(Boolean)
        .join('\n\n')
      return {
        id: scrub(pick(o, ['id']), 60) || `pin-${i + 1}`,
        label: scrub(pick(o, ['label_fr', 'label', 'title', 'name', 'titre', 'nom']), 120) || `Pin ${i + 1}`,
        protocol: protocol || 'Non précisé',
        description,
        status: humanStatus(scrub(pick(o, ['status', 'statut', 'etat']), 80)),
        firstSeen: scrub(pick(o, ['premiere_vue_prouvee', 'firstSeen', 'first_seen', 'depuis', 'dateDebut', 'premiereObservation']), 60),
        lastSeen: scrub(pick(o, ['derniere_vue_prouvee', 'lastSeen', 'last_seen', 'dernier', 'dateFin', 'derniereObservation']), 60),
        count: num(pick(o, ['count', 'nombre', 'occurrences', 'appareils', 'nbAppareils'])),
        area: scrub(pick(o, ['area', 'zone', 'ville', 'localisation', 'approxLabel', 'lieu', 'region']) ?? posApprox.ville_approx, 120),
        typeConnexion: scrub(pick(o, ['type_connexion']), 160),
        nature: scrub(pick(o, ['nature']), 60),
        preuves: joinList(pick(o, ['preuves']), 500),
        rayonKm: num(pick(o, ['rayon_km_approx'])),
        gpsProuve: typeof o.gps_prouve === 'boolean' ? o.gps_prouve : null,
        methodeLocalisation: scrub(pick(o, ['methode_localisation', 'methodeLocalisation']), 500),
        confianceLocalisation: scrub(pick(o, ['confiance_localisation', 'confianceLocalisation']), 200),
        niveauLocalisation: num(pick(o, ['niveau_hierarchie_localisation', 'niveauLocalisation'])),
        coords: coordsOf(o),
        x: num(o.x),
        y: num(o.y),
        kind:
          categorie === 'wifi' ? 'wifi' : categorie === 'autre' ? 'autre' : /wi-?fi|wlan|802\.11/.test(cat) ? 'wifi' : 'autre',
        flash: /dlna|streaming|relay|relais|rtmp|rtsp|srt|hls/.test(cat),
        pos: { x: 50, y: 48 },
        dx: 0,
        dy: 0,
      }
    })
  placePins(pins)
  return pins
}

function placePins(pins: Pin[]): { center: { lat: number; lng: number }; spanLng: number } | null {
  const withCoords = pins.filter((p) => p.coords)
  let proj: ((p: Pin) => { x: number; y: number }) | null = null
  let view: { center: { lat: number; lng: number }; spanLng: number } | null = null
  if (withCoords.length) {
    const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
    const cLat = med(withCoords.map((p) => p.coords!.lat))
    const cLng = med(withCoords.map((p) => p.coords!.lng))
    // Cadre sur le groupe principal; les relais lointains (autre ville) sont ramenés au bord.
    const near = withCoords.filter((p) => Math.abs(p.coords!.lat - cLat) < 1 && Math.abs(p.coords!.lng - cLng) < 1.4)
    const base = near.length ? near : withCoords
    const lats = base.map((p) => p.coords!.lat)
    const lngs = base.map((p) => p.coords!.lng)
    const spanLat = Math.max(Math.max(...lats) - Math.min(...lats), 0.07)
    const spanLng = Math.max(Math.max(...lngs) - Math.min(...lngs), 0.1)
    const minLat = (Math.min(...lats) + Math.max(...lats)) / 2 - spanLat / 2
    const minLng = (Math.min(...lngs) + Math.max(...lngs)) / 2 - spanLng / 2
    proj = (p) => ({
      x: 10 + (80 * (p.coords!.lng - minLng)) / spanLng,
      y: 90 - (80 * (p.coords!.lat - minLat)) / spanLat,
    })
    view = {
      center: {
        lat: Math.round((minLat + spanLat / 2) * 100) / 100,
        lng: Math.round((minLng + spanLng / 2) * 100) / 100,
      },
      spanLng,
    }
  }
  for (const p of pins) {
    if (p.x !== undefined && p.y !== undefined) p.pos = { x: p.x, y: p.y }
    else if (p.coords && proj) p.pos = proj(p)
    p.pos.x = Math.round(Math.min(92, Math.max(8, p.pos.x)) * 10) / 10
    p.pos.y = Math.round(Math.min(88, Math.max(10, p.pos.y)) * 10) / 10
  }
  // Décalage visuel (spirale dorée) pour les pins au même endroit ou presque.
  const groups = new Map<string, Pin[]>()
  for (const p of pins) {
    const k = `${Math.round(p.pos.x / 4)}:${Math.round(p.pos.y / 4)}`
    groups.set(k, [...(groups.get(k) ?? []), p])
  }
  for (const g of groups.values()) {
    g.forEach((p, i) => {
      if (g.length < 2) return
      const angle = i * 2.39996
      const radius = 30 + 15 * Math.floor(i / 6) + (i % 6) * 3
      p.dx = Math.round(Math.cos(angle) * radius)
      p.dy = Math.round(Math.sin(angle) * radius * 0.78)
    })
  }
  return view
}

function mapsUrl(p: Pin): string {
  const q = p.coords ? `${p.coords.lat.toFixed(2)},${p.coords.lng.toFixed(2)}` : p.area || 'Québec, QC'
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

// Hiérarchie d'Anthony : 1 GPS prouvé, 2 estimation sourcée, 3 step back.
// Jamais de GPS, de triangulation ni d'adresse exacte inventés.
function methodeType(p: Pin): string {
  if (p.gpsProuve) return 'GPS prouvé'
  const m = p.methodeLocalisation.toLowerCase()
  if (/triangulat/.test(m)) return 'Triangulation'
  if (p.niveauLocalisation === 3 || /step back/.test(m)) return 'Estimation prudente (step back) — pin symbolique'
  if (/ville du relais|nommé par sa ville|géolocalisation au niveau de la ville/.test(m))
    return 'Estimation — ville du relais, sans GPS'
  if (p.methodeLocalisation) return 'Estimation sourcée au niveau de la ville, sans GPS'
  return ''
}

function niveauLabel(p: Pin): string {
  if (p.niveauLocalisation === 1) return '1 — GPS prouvé'
  if (p.niveauLocalisation === 2) return '2 — estimation sourcée'
  if (p.niveauLocalisation === 3) return '3 — step back, meilleure estimation prudente'
  return ''
}

function fmtDate(s: string): string {
  if (!s) return ''
  const d = new Date(s)
  if (!Number.isNaN(d.getTime()) && /\d{4}-\d{2}-\d{2}/.test(s)) {
    return new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }).format(d)
  }
  return s
}

const css = `
.ap-legend{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:18px 0 4px}
.ap-legend-title{font-weight:900;letter-spacing:.06em;text-transform:uppercase;font-size:12px;color:#aab0d6}
.ap-filter{display:inline-flex;align-items:center;gap:9px;padding:9px 16px;border-radius:999px;cursor:pointer;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.06);color:#f4f2ff;font:inherit;font-weight:800;font-size:14px;transition:transform .15s,border-color .15s,background .15s}
.ap-filter:hover{transform:translateY(-1px)}
.ap-filter[aria-pressed="true"]{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.55)}
.ap-filter:focus-visible,.ap-pin:focus-visible,.ap-item:focus-visible,.ap-maps:focus-visible{outline:3px solid #f0abfc;outline-offset:3px}
.ap-swatch{width:18px;height:18px;flex:none;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.ap-swatch.wifi{border-radius:50%;background:linear-gradient(135deg,#22d3ee,#34d399)}
.ap-swatch.autre{border-radius:5px;transform:rotate(45deg);background:linear-gradient(135deg,#f59e0b,#e879f9)}
.ap-count{opacity:.75;font-weight:700}
.ap-mapbox{position:relative;margin-top:16px;border-radius:26px;overflow:hidden;border:1px solid rgba(165,180,252,.4);box-shadow:0 24px 60px rgba(0,0,0,.4);background:#0a0d28}
.ap-map{border:0;width:100%;height:440px;display:block;filter:saturate(.88) hue-rotate(8deg);pointer-events:none}
.ap-map-note{position:absolute;left:12px;bottom:12px;z-index:5;max-width:min(92%,430px);padding:7px 13px;border-radius:999px;background:rgba(8,8,28,.85);border:1px solid rgba(255,255,255,.22);font-size:12px;font-weight:800;line-height:1.35;color:#f4f2ff;pointer-events:none}
.ap-pin{position:absolute;z-index:3;width:46px;height:46px;margin:0;padding:0;border:0;background:none;cursor:pointer;transform:translate(-50%,-50%)}
.ap-pin .marker{position:absolute;inset:5px;display:grid;place-items:center;border:2.5px solid #fff;box-shadow:0 10px 22px rgba(0,0,0,.55);font-size:15px;font-weight:950;color:#0b1026;transition:transform .18s}
.ap-pin.wifi .marker{border-radius:50% 50% 50% 6px;background:linear-gradient(135deg,#22d3ee,#34d399)}
.ap-pin.autre .marker{border-radius:9px;transform:rotate(45deg);background:linear-gradient(135deg,#f59e0b,#e879f9)}
.ap-pin.autre .marker b{transform:rotate(-45deg)}
.ap-pin:hover .marker{transform:scale(1.14)}
.ap-pin.autre:hover .marker{transform:rotate(45deg) scale(1.14)}
.ap-pin[aria-pressed="true"]{z-index:6}
.ap-pin[aria-pressed="true"] .marker{transform:scale(1.28);box-shadow:0 0 0 4px rgba(255,255,255,.85),0 14px 30px rgba(0,0,0,.6)}
.ap-pin.autre[aria-pressed="true"] .marker{transform:rotate(45deg) scale(1.28)}
.ap-pin .bubble{position:absolute;left:50%;bottom:calc(100% + 2px);transform:translateX(-50%);width:max-content;max-width:200px;padding:6px 12px;border-radius:999px;text-align:center;background:rgba(8,8,28,.88);border:1px solid rgba(240,171,252,.65);font-size:12px;font-weight:900;line-height:1.25;color:#fff;pointer-events:none;opacity:0;transition:opacity .15s}
.ap-pin:hover .bubble,.ap-pin:focus-visible .bubble,.ap-pin[aria-pressed="true"] .bubble{opacity:1}
.ap-cols{display:grid;grid-template-columns:1fr 1.1fr;gap:16px;margin-top:16px;align-items:start}
.ap-list{list-style:none;margin:0;padding:0;display:grid;gap:10px;max-height:560px;overflow:auto}
.ap-item{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;cursor:pointer;padding:14px 16px;border-radius:18px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.055);color:#f4f2ff;font:inherit;transition:border-color .15s,background .15s}
.ap-item:hover{border-color:rgba(165,180,252,.65)}
.ap-item[aria-current="true"]{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.55)}
.ap-item .num{flex:none;width:30px;height:30px;display:grid;place-items:center;border:2px solid #fff;font-weight:950;font-size:14px;color:#0b1026}
.ap-item.wifi .num{border-radius:50% 50% 50% 6px;background:linear-gradient(135deg,#22d3ee,#34d399)}
.ap-item.autre .num{border-radius:8px;background:linear-gradient(135deg,#f59e0b,#e879f9)}
.ap-item .lab{font-weight:900;line-height:1.3}
.ap-item .sub{color:#9aa1c7;font-size:13px;line-height:1.4}
.ap-detail{border:1px solid rgba(255,255,255,.13);border-radius:22px;padding:20px 22px;background:rgba(10,12,34,.55)}
.ap-detail h3{margin:0 0 6px;font-size:23px;line-height:1.2}
.ap-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.ap-chip{padding:5px 12px;border-radius:999px;font-size:12.5px;font-weight:900;letter-spacing:.04em;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.07)}
.ap-chip.wifi{border-color:rgba(34,211,238,.7);color:#a5f3fc}
.ap-chip.autre{border-color:rgba(232,121,249,.7);color:#f5d0fe}
@keyframes ap-flash{0%,100%{opacity:1;color:#fde68a;text-shadow:0 0 16px rgba(251,191,36,.95)}50%{opacity:.25;color:#fff;text-shadow:none}}
.ap-chip.flash{animation:ap-flash 1.05s steps(1) infinite;border-color:rgba(251,191,36,.8)}
.ap-desc{color:#d3d6f2;margin:8px 0 0;white-space:pre-line}
.ap-meta{display:grid;grid-template-columns:auto 1fr;gap:5px 16px;margin:16px 0 0;font-size:14.5px}
.ap-meta dt{color:#aab0d6;font-weight:850;text-transform:uppercase;font-size:11.5px;letter-spacing:.07em;padding-top:3px}
.ap-meta dd{margin:0}
.ap-maps{display:inline-flex;align-items:center;gap:10px;margin-top:20px;padding:14px 24px;border-radius:999px;background:linear-gradient(90deg,#0891b2,#059669);color:#fff;font-weight:900;text-decoration:none;box-shadow:0 14px 38px rgba(8,145,178,.38);transition:transform .15s}
.ap-maps:hover{transform:translateY(-2px) scale(1.02)}
.ap-empty{color:#b9bce0;padding:18px;border:1px dashed rgba(255,255,255,.13);border-radius:18px}
@media (max-width:900px){.ap-map{height:380px}.ap-cols{grid-template-columns:1fr}.ap-list{max-height:none}}
@media (max-width:560px){.ap-map{height:330px}.ap-pin{width:42px;height:42px}.ap-pin .bubble{max-width:140px}}
@media (prefers-reduced-motion:reduce){.ap-chip.flash{animation:none;opacity:1;color:#fde68a}.ap-pin .marker,.ap-filter,.ap-maps{transition:none}}
`

export default function AuditPins({ pins: rawPins }: { pins: unknown }) {
  const pins = useMemo(() => {
    const parsed = normalizePins(rawPins)
    return parsed.length ? parsed : normalizePins(FALLBACK_PINS)
  }, [rawPins])
  const view = useMemo(() => {
    const withCoords = pins.filter((p) => p.coords)
    if (!withCoords.length) return null
    const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
    const cLat = med(withCoords.map((p) => p.coords!.lat))
    const cLng = med(withCoords.map((p) => p.coords!.lng))
    const near = withCoords.filter((p) => Math.abs(p.coords!.lat - cLat) < 1 && Math.abs(p.coords!.lng - cLng) < 1.4)
    const base = near.length ? near : withCoords
    const lats = base.map((p) => p.coords!.lat)
    const lngs = base.map((p) => p.coords!.lng)
    return {
      center: {
        lat: Math.round(((Math.min(...lats) + Math.max(...lats)) / 2) * 100) / 100,
        lng: Math.round(((Math.min(...lngs) + Math.max(...lngs)) / 2) * 100) / 100,
      },
      spanLng: Math.max(Math.max(...lngs) - Math.min(...lngs), 0.1),
    }
  }, [pins])
  const [filter, setFilter] = useState<'tout' | 'wifi' | 'autre'>('tout')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const visible = pins.filter((p) => filter === 'tout' || p.kind === filter)
  const selected = visible.find((p) => p.id === selectedId) ?? visible[0] ?? null
  const count = (f: 'tout' | 'wifi' | 'autre') => pins.filter((p) => f === 'tout' || p.kind === f).length
  const zoom = !view ? 9 : view.spanLng > 1.2 ? 8 : view.spanLng > 0.5 ? 9 : view.spanLng > 0.22 ? 10 : view.spanLng > 0.1 ? 11 : 12
  const mapSrc = view
    ? `https://www.google.com/maps?q=${view.center.lat.toFixed(2)},${view.center.lng.toFixed(2)}&z=${zoom}&output=embed`
    : 'https://www.google.com/maps?q=Qu%C3%A9bec%20City%2C%20QC&z=9&output=embed'

  const rows: Array<[string, string]> = selected
    ? ([
        ['Protocole', selected.protocol],
        ['Statut', selected.status],
        ['Première observation', fmtDate(selected.firstSeen)],
        ['Dernière observation', fmtDate(selected.lastSeen)],
        ['Nombre observé', selected.count !== undefined ? String(selected.count) : ''],
        ['Type de connexion', selected.typeConnexion],
        ['Nature', selected.nature],
        ['Zone approximative', selected.area || 'Région de Québec, QC'],
        ['Méthode de localisation', methodeType(selected)],
        ['Détail de la méthode', selected.methodeLocalisation],
        ['GPS prouvé', selected.gpsProuve === null ? '' : selected.gpsProuve ? 'Oui' : 'Non — aucun GPS, position estimée'],
        ['Niveau de localisation', niveauLabel(selected)],
        ['Niveau de confiance', selected.confianceLocalisation],
        ['Rayon approximatif', selected.rayonKm !== undefined ? `environ ${selected.rayonKm} km` : ''],
        ['Preuves', selected.preuves],
      ] as Array<[string, string]>).filter((r) => r[1])
    : []

  return (
    <section className="audit-panel" aria-label="Pins du réseau, localisation approximative">
      <style>{css}</style>
      <h2>📍 Pins du réseau — respire 🐾</h2>
      <p className="audit-muted">
        Chaque pin = un protocole ou un bout de réseau observé, en position{' '}
        <strong>approximative</strong> seulement (région de Québec). Touche un pin ou un élément de la
        liste pour sa description détaillée, puis ouvre sa position approximative dans Google Maps.
        Chaque pin dit sa méthode de localisation, son niveau de confiance et son rayon approximatif. Aucune adresse exacte, aucun GPS inventé, aucun identifiant d’appareil, aucun nom de réseau. DJ Cat veille, miaou miaou.
      </p>

      <div className="ap-legend" role="group" aria-label="Légende et filtre des pins">
        <span className="ap-legend-title">Légende</span>
        <button type="button" className="ap-filter" aria-pressed={filter === 'tout'} onClick={() => setFilter('tout')}>
          🐾 Tout <span className="ap-count">({count('tout')})</span>
        </button>
        <button type="button" className="ap-filter" aria-pressed={filter === 'wifi'} onClick={() => setFilter('wifi')}>
          <span className="ap-swatch wifi" aria-hidden="true" /> Wi-Fi — depuis septembre 2026{' '}
          <span className="ap-count">({count('wifi')})</span>
        </button>
        <button type="button" className="ap-filter" aria-pressed={filter === 'autre'} onClick={() => setFilter('autre')}>
          <span className="ap-swatch autre" aria-hidden="true" /> Autres protocoles / réseau{' '}
          <span className="ap-count">({count('autre')})</span>
        </button>
      </div>

      <div className="ap-mapbox">
        <iframe
          title="Carte, localisation approximative, région de Québec"
          src={mapSrc}
          className="ap-map"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          tabIndex={-1}
          aria-hidden="true"
        />
        {visible.map((p) => {
          const n = pins.indexOf(p) + 1
          return (
            <button
              key={p.id}
              type="button"
              className={`ap-pin ${p.kind}`}
              aria-pressed={selected?.id === p.id}
              aria-label={`Pin ${n} : ${p.label}, ${p.protocol}`}
              style={{ left: `${p.pos.x}%`, top: `${p.pos.y}%`, marginLeft: p.dx, marginTop: p.dy }}
              onClick={() => setSelectedId(p.id)}
            >
              <span className="bubble">{p.label}</span>
              <span className="marker"><b>{n}</b></span>
            </button>
          )
        })}
        <div className="ap-map-note">
          🐾 Position approximative seulement — les pins au même endroit sont décalés pour rester lisibles, les relais lointains sont ramenés au bord. Respire.
        </div>
      </div>

      <div className="ap-cols">
        <ul className="ap-list" aria-label="Liste des pins">
          {visible.length === 0 && <li className="ap-empty">Aucun pin dans cette catégorie pour le moment. Respire 🐾</li>}
          {visible.map((p) => {
            const n = pins.indexOf(p) + 1
            const sub = [p.protocol, p.status, p.firstSeen ? `depuis le ${fmtDate(p.firstSeen)}` : '']
              .filter(Boolean)
              .join(' · ')
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={`ap-item ${p.kind}`}
                  aria-current={selected?.id === p.id}
                  onClick={() => setSelectedId(p.id)}
                >
                  <span className="num" aria-hidden="true">{n}</span>
                  <span>
                    <span className="lab">{p.label}</span>
                    <br />
                    <span className="sub">{sub}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <article className="ap-detail" aria-live="polite">
          {selected ? (
            <>
              <h3>{selected.label}</h3>
              <div className="ap-chips">
                <span className={`ap-chip ${selected.kind}`}>
                  {selected.kind === 'wifi' ? '📶 Wi-Fi' : '⚡ Autre protocole / réseau'}
                </span>
                <span className={`ap-chip${selected.flash ? ' flash' : ''}`}>
                  {selected.flash ? `⚡ ${selected.protocol} ⚡` : selected.protocol}
                </span>
                {selected.status && <span className="ap-chip">{selected.status}</span>}
                {selected.gpsProuve === false && <span className="ap-chip">🛰️ GPS non prouvé — estimation</span>}
                {selected.gpsProuve === true && <span className="ap-chip">🛰️ GPS prouvé</span>}
              </div>
              {selected.description && <p className="ap-desc">{selected.description}</p>}
              <dl className="ap-meta">
                {rows.map(([k, v]) => (
                  <div key={k} style={{ display: 'contents' }}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <a className="ap-maps" href={mapsUrl(selected)} target="_blank" rel="noopener noreferrer">
                📍 Ouvrir dans Google Maps (position approximative)
              </a>
              <p className="audit-muted" style={{ marginTop: 12, fontSize: 13 }}>
                🐱 DJ Cat confirme : position approximative seulement, jamais une adresse exacte. Respire.
              </p>
            </>
          ) : (
            <p className="audit-muted">Touche un pin pour sa description. Respire.</p>
          )}
        </article>
      </div>
    </section>
  )
}
