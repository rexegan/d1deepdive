// Turns the College Football Playoff data file plus ESPN's live postseason
// games into a resolved bracket: who plays in each game, when, where, on
// what network, and who won.
import { CFP } from './data/cfp.js'

export const bySeed = Object.fromEntries(CFP.seeds.map((t) => [t.seed, t]))
export const seedOfId = (id) => CFP.seeds.find((t) => t.id === String(id)) ?? null
const gameById = Object.fromEntries(CFP.games.map((g) => [g.id, g]))

/** ESPN query range: the day before the first round to the day after the title game. */
export function playoffRange() {
  const day = (iso, shift) => {
    const d = new Date(iso)
    d.setUTCDate(d.getUTCDate() + shift)
    return d.toISOString().slice(0, 10).replace(/-/g, '')
  }
  const final = CFP.games.find((g) => g.round === 'final')
  return `${day(CFP.firstRoundWindows[0].date, -1)}-${day(final.date, 1)}`
}

/** Every seed that could come out of a game (its winner's possible teams). */
export function candidates(id) {
  const g = gameById[id]
  if (g.round === 'r1') return [...g.seeds]
  if (g.round === 'qf') return [g.seed, ...candidates(g.from)]
  return g.from.flatMap(candidates)
}

/** Each side of a game as the seeds that could fill it. */
function sides(g) {
  if (g.round === 'r1') return g.seeds.map((s) => [s])
  if (g.round === 'qf') return [[g.seed], candidates(g.from)]
  return g.from.map(candidates)
}

const sideFeeder = (g, i) => (g.round === 'r1' ? null : g.round === 'qf' ? (i === 1 ? g.from : null) : g.from[i])

function findEvent(events, a, b) {
  return events.find((e) => {
    const ids = [e.home?.id, e.away?.id].map(String)
    return ids.includes(a.id) && ids.includes(b.id)
  })
}

/**
 * Resolve the bracket. Returns { games: { id: resolved }, order: [ids] } where
 * a resolved game has teams [top, bottom] (seed objects or null), the seeds
 * each side could still be, the matching ESPN event, winner, date, tv, site.
 */
export function resolveBracket(events = []) {
  const out = {}
  const winnerOf = (id) => out[id]?.winner ?? null
  for (const g of CFP.games) {
    const teams =
      g.round === 'r1'
        ? g.seeds.map((s) => bySeed[s])
        : g.round === 'qf'
          ? [bySeed[g.seed], winnerOf(g.from)]
          : g.from.map(winnerOf)
    const possible = sides(g).map((seeds, i) => {
      const feeder = sideFeeder(g, i)
      // Narrow to who's still alive on this side.
      if (!feeder) return seeds
      const w = winnerOf(feeder)
      return w ? [w.seed] : seeds.filter((s) => !isOut(out, s))
    })
    const event = teams[0] && teams[1] ? findEvent(events, teams[0], teams[1]) : null
    const manual = CFP.results[g.id]
    let winner = null
    if (event?.state === 'post') {
      const w = [event.home, event.away].find((c) => c?.winner)
      winner = w ? seedOfId(w.id) : null
    } else if (manual?.winner) winner = seedOfId(manual.winner)
    const scoreOf = (t) => {
      if (!t) return ''
      if (event) return [event.home, event.away].find((c) => String(c?.id) === t.id)?.score ?? ''
      if (manual?.score && winner) {
        const [w, l] = manual.score.split('-')
        return t.id === winner.id ? w : l
      }
      return ''
    }
    const host = g.round === 'r1' ? bySeed[g.seeds[0]] : null
    // Away team first, home team second. ESPN's designated home team wins when
    // the game is on the board; otherwise the higher seed is home (it hosts
    // first-round games and is the designated home team at neutral sites).
    let homeIdx = 1
    if (event?.home && teams.some((t) => t?.id === String(event.home.id))) {
      homeIdx = teams.findIndex((t) => t?.id === String(event.home.id))
    } else if (g.round === 'r1' || g.round === 'qf') homeIdx = 0
    else if (teams[0] && teams[1]) homeIdx = teams[0].seed < teams[1].seed ? 0 : 1
    out[g.id] = {
      ...g,
      teams,
      possible,
      waiting: possible.map((seeds, i) => {
        const f = sideFeeder(g, i) && gameById[sideFeeder(g, i)]
        return f && seeds.length > 2 ? `Winner of the ${f.short === 'Title' ? 'title game' : `${f.short} Bowl`}` : null
      }),
      event,
      winner,
      scores: teams.map(scoreOf),
      state: event?.state ?? (winner ? 'post' : 'pre'),
      detail: event?.detail ?? '',
      date: event?.date ?? g.date,
      tv: event?.broadcast || g.tv,
      stadium: g.stadium ?? host?.stadium,
      city: g.city ?? host?.city,
      title: g.bowl ?? `First Round at ${host?.name}`,
      // Indexes into teams/possible/waiting/scores in display order: [away, home].
      order: homeIdx === 0 ? [1, 0] : [0, 1],
    }
  }
  return out
}

function isOut(resolved, seed) {
  return Object.values(resolved).some(
    (r) => r.winner && r.teams.some((t) => t?.seed === seed) && r.winner.seed !== seed,
  )
}

/** The round a seed is eliminated in, or null while alive (or champion). */
export function eliminatedIn(resolved, seed) {
  const r = Object.values(resolved).find(
    (x) => x.winner && x.teams.some((t) => t?.seed === seed) && x.winner.seed !== seed,
  )
  return r ?? null
}

/** A team's road to the title: one step per round it plays (or could play). */
export function pathFor(resolved, seed) {
  const steps = []
  if (seed <= 4) steps.push({ round: 'bye' })
  for (const g of CFP.games) {
    const r = resolved[g.id]
    const side = r.possible.findIndex((p) => p.includes(seed)) // side the team would be on
    const onSide = side >= 0 ? side : sides(g).findIndex((p) => p.includes(seed))
    if (onSide < 0) continue
    const other = 1 - onSide
    steps.push({ game: r, opponents: r.teams[other] ? [r.teams[other]] : r.possible[other].map((s) => bySeed[s]) })
  }
  return steps
}

/** "Winner of No. 8 Miami / No. 9 Texas Tech" for an empty bracket slot. */
export function slotLabel(seeds) {
  return seeds.map((s) => `${s} ${bySeed[s].name}`).join(' / ')
}
