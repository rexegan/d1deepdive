// Builds public/data/teams.json: every Division I team in each sport, for the
// site-wide search. ESPN's /teams list has no CORS headers, so the browser
// can't load it; standings (which the browser can load) leave teams out in
// some sports, baseball and softball most of all.
//   sports: { cfb: [[id, location, nickname, abbreviation, short name, logo, color, confId], ...], ... }
// confId is the ESPN conference (standings group) id; baseball and softball
// have none (the app borrows basketball's conferences by school name).
// Runs in CI before the Vite build; on failure it writes what it has so the
// site still deploys.
import { mkdir, writeFile } from 'node:fs/promises'

const SITE = 'https://site.api.espn.com/apis/site/v2/sports'
const CORE = 'https://site.api.espn.com/apis/v2/sports'

const SPORTS = [
  { id: 'cfb', path: 'football/college-football', groups: ['80', '81'] },
  { id: 'mbb', path: 'basketball/mens-college-basketball', groups: ['50'] },
  { id: 'wbb', path: 'basketball/womens-college-basketball', groups: ['50'] },
  { id: 'bsb', path: 'baseball/college-baseball', groups: [null], d1From: 'mbb' },
  { id: 'sb', path: 'baseball/college-softball', groups: [null], d1From: 'wbb' },
]

async function getJSON(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      return await res.json()
    } catch (err) {
      if (i >= tries) throw err
      await new Promise((r) => setTimeout(r, 1000 * i))
    }
  }
}

const key = (s) =>
  (s ?? '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/\bst\b\.?/g, 'state')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

function row(t, confId) {
  const logo = t.logos?.[0]?.href ?? t.logo ?? ''
  return [
    String(t.id),
    t.location ?? t.displayName ?? '',
    t.name ?? '',
    t.abbreviation ?? '',
    t.shortDisplayName ?? '',
    logo,
    t.color ?? '',
    confId ?? '',
  ]
}

// Standings: team id -> conference id, and the team objects themselves.
async function standingsTeams(sport, group) {
  const q = group ? `?group=${group}` : ''
  const raw = await getJSON(`${CORE}/${sport.path}/standings${q}`)
  const out = new Map()
  const walk = (node, conf) => {
    const confId = conf ?? node.id
    for (const e of node.standings?.entries ?? []) if (e.team?.id) out.set(String(e.team.id), { team: e.team, confId })
    for (const c of node.children ?? []) walk(c, confId)
  }
  for (const c of raw.children ?? []) walk(c, null)
  return out
}

async function listTeams(sport, group) {
  const q = new URLSearchParams({ limit: '1000' })
  if (group) q.set('groups', group)
  const raw = await getJSON(`${SITE}/${sport.path}/teams?${q}`)
  return (raw.sports?.[0]?.leagues?.[0]?.teams ?? []).map((x) => x.team).filter((t) => t?.id)
}

// D1 baseball schools without D1 basketball.
const D1_EXTRA = { bsb: new Set(['Dallas Baptist']) }

const result = {}
for (const sport of SPORTS) {
  const rows = new Map()
  try {
    for (const group of sport.groups) {
      let standings = new Map()
      try {
        standings = group ? await standingsTeams(sport, group) : new Map()
      } catch (err) {
        console.warn(`${sport.id} standings ${group}: ${err.message}`)
      }
      let listed = []
      try {
        listed = await listTeams(sport, group)
      } catch (err) {
        console.warn(`${sport.id} teams ${group}: ${err.message}`)
      }
      console.log(`${sport.id} group ${group}: teams list ${listed.length}, standings ${standings.size}`)
      // ESPN's /teams list ignores groups for football (it returns every
      // division), so standings decide who's in a group.
      const byId = new Map(listed.map((t) => [String(t.id), t]))
      if (standings.size > 50) {
        for (const [id, s] of standings) rows.set(id, row({ ...s.team, ...byId.get(id) }, s.confId))
      } else if (!group) {
        for (const t of listed) if (t.isActive !== false) rows.set(String(t.id), row(t))
      }
    }
    // Baseball and softball lists include non-D1 schools: keep the ones that
    // play D1 basketball (nearly every D1 baseball/softball school does).
    if (sport.d1From && result[sport.d1From]?.length > 300) {
      const d1 = new Set(result[sport.d1From].flatMap((r) => [key(r[1]), key(`${r[1]} ${r[2]}`)]))
      const before = rows.size
      const dropped = []
      for (const [id, r] of rows)
        if (!D1_EXTRA[sport.id]?.has(r[1]) && !d1.has(key(r[1])) && !d1.has(key(`${r[1]} ${r[2]}`))) rows.delete(id), dropped.push(r[1])
      if (process.env.PROBE) console.log(`${sport.id} dropped: ${dropped.join(' | ')}`)
      console.log(`${sport.id}: kept ${rows.size} of ${before} as D1`)
    }
  } catch (err) {
    console.warn(`${sport.id}: ${err.message}`)
  }
  result[sport.id] = [...rows.values()].sort((a, b) => a[1].localeCompare(b[1]))
  console.log(`${sport.id}: ${result[sport.id].length} teams`)
}

await mkdir('public/data', { recursive: true })
await writeFile('public/data/teams.json', JSON.stringify({ built: new Date().toISOString(), sports: result }))
console.log('teams.json written')
