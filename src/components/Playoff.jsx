import { useMemo, useState } from 'react'
import { fetchGameQB, fetchHeadCoach, fetchPlayerStats, fetchPlayoffLive, fetchTeam, fetchTeamStats, sportById } from '../api.js'
import { CFP, ROUND_LABEL } from '../data/cfp.js'
import { buildHash, useData } from '../hooks.js'
import { eliminatedIn, pathFor, playoffRange, resolveBracket, seedOfId, slotLabel } from '../playoff.js'
import { openGame, openTeam } from '../team.js'
import { Headshot, PlayerView } from './Roster.jsx'
import TeamLogo from './TeamLogo.jsx'
import { Loading, Updated } from './Status.jsx'

const logoOf = (id) => `https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png`
const teamHash = (t) => buildHash('cfb', 'playoff', { team: t.id })

const fmtDay = (iso) => new Date(iso).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
const fmtTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
const hintDay = (ymd) => fmtDay(`${ymd}T18:00:00Z`)

/** "Sat, Dec 19 · 11:00 AM CST", or what's known before the times are set. */
function when(g) {
  if (g.date) return { day: fmtDay(g.date), time: fmtTime(g.date) }
  if (g.round === 'r1') {
    const w = CFP.firstRoundWindows
    return { day: `${fmtDay(w[0].date)} – ${fmtDay(w[w.length - 1].date)}`, time: 'Kickoff window TBA' }
  }
  return { day: g.dateHint ? hintDay(g.dateHint) : 'TBA', time: 'Kickoff window TBA' }
}

function tvOf(g) {
  if (g.tv) return g.tv
  if (g.round === 'r1') return 'ESPN/ABC or TNT'
  if (g.dateHint) return 'ESPN/ABC or TNT'
  return 'TBA'
}

function usePlayoffLive() {
  return useData(({ fresh }) => fetchPlayoffLive(playoffRange(), { fresh }), [], {
    shouldPoll: (events) => events.some((e) => e.state === 'in'),
  })
}

function StatusBadge() {
  return CFP.status === 'official' ? (
    <span className="cfp-badge official">Official bracket</span>
  ) : (
    <span className="cfp-badge projected">Projected</span>
  )
}

// ---------- bracket ----------

function Slot({ team, possible, waiting, score, winner, loser }) {
  if (!team)
    return (
      <div className="cfp-slot tbd">
        <span className="cfp-seed" />
        <span className="muted">{waiting ?? `Winner: ${slotLabel(possible)}`}</span>
      </div>
    )
  return (
    <a href={teamHash(team)} className={`cfp-slot${winner ? ' won' : ''}${loser ? ' lost' : ''}`}>
      <span className="cfp-seed">{team.seed}</span>
      <TeamLogo src={logoOf(team.id)} size={22} />
      <span className="cfp-name">{team.name}</span>
      {score !== '' ? <span className="cfp-score">{score}</span> : <span className="muted tiny">{team.record}</span>}
    </a>
  )
}

function GameBox({ g }) {
  const w = when(g)
  const live = g.state === 'in'
  const openEvent = () =>
    g.event && openGame({ sport: 'cfb', id: g.event.id, away: g.event.away, home: g.event.home })
  return (
    <div className={`cfp-game r-${g.round}${live ? ' is-live' : ''}`}>
      <button className="cfp-game-head" onClick={openEvent} disabled={!g.event} title={g.event ? 'Open game details' : undefined}>
        <strong>
          {g.round === 'r1' ? 'First Round' : g.short === 'Title' ? 'National Championship' : `${g.short} Bowl`}
          {g.tbc && <span className="cfp-tbc">TBC</span>}
        </strong>
        <span className="muted">
          {live ? (
            <span className="live">
              <span className="live-dot" /> {g.detail}
            </span>
          ) : g.state === 'post' ? (
            g.detail || 'Final'
          ) : (
            w.day
          )}
        </span>
      </button>
      {g.teams.map((t, i) => (
        <Slot
          key={i}
          team={t}
          possible={g.possible[i]}
          waiting={g.waiting[i]}
          score={g.scores[i]}
          winner={g.winner && t && g.winner.id === t.id}
          loser={g.winner && t && g.winner.id !== t.id}
        />
      ))}
      <div className="cfp-game-foot muted tiny">
        {g.state === 'pre' && g.date && <span>{fmtTime(g.date)} · </span>}
        {tvOf(g)} · {g.stadium}, {g.city}
      </div>
    </div>
  )
}

function Bracket({ resolved }) {
  const col = (round) => CFP.games.filter((g) => g.round === round).map((g) => resolved[g.id])
  const champ = resolved.final.winner
  return (
    <div className="cfp-bracket">
      {[
        ['r1', 'First Round', 'Dec 18–19 · campus sites'],
        ['qf', 'Quarterfinals', 'Dec 30 – Jan 1'],
        ['sf', 'Semifinals', 'Jan 14–15'],
        ['final', 'Championship', 'Jan 25 · Las Vegas'],
      ].map(([round, label, sub]) => (
        <div key={round} className={`cfp-col c-${round}`}>
          <h3>
            {label} <span className="muted cfp-col-sub">{sub}</span>
          </h3>
          <div className="cfp-col-games">
            {col(round).map((g) => (
              <GameBox key={g.id} g={g} />
            ))}
            {round === 'final' && (
              <div className="cfp-champ">
                <span className="label">National champion</span>
                {champ ? (
                  <a href={teamHash(champ)} className="cfp-champ-team">
                    <img src={logoOf(champ.id)} alt="" width={40} height={40} />
                    <strong>{champ.name}</strong>
                  </a>
                ) : (
                  <span className="cfp-trophy" aria-hidden="true">
                    🏆
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------- schedule table ----------

function ScheduleTable({ resolved }) {
  return (
    <div className="ns-table-wrap">
      <table className="cfp-sched">
        <thead>
          <tr>
            <th className="left">Game</th>
            <th className="left">Matchup</th>
            <th className="left">Date</th>
            <th className="left">Kickoff</th>
            <th className="left">TV</th>
            <th className="left">Stadium</th>
          </tr>
        </thead>
        <tbody>
          {CFP.games.map((g0) => {
            const g = resolved[g0.id]
            const w = when(g)
            return (
              <tr key={g.id}>
                <td className="left">
                  <strong>{g.round === 'r1' ? 'First Round' : g.bowl}</strong>
                  {g.tbc && <span className="cfp-tbc">TBC</span>}
                  <div className="muted tiny">{g.round === 'r1' ? `At No. ${g.teams[0].seed} ${g.teams[0].name}` : ROUND_LABEL[g.round]}</div>
                </td>
                <td className="left cfp-sched-match">
                  {g.teams.map((t, i) => (
                    <div key={i}>
                      {t ? (
                        <a href={teamHash(t)} className="team-link">
                          <span className="cfp-seed sm">{t.seed}</span> {t.name}
                          {g.scores[i] !== '' && <strong> {g.scores[i]}</strong>}
                        </a>
                      ) : (
                        <span className="muted">{g.waiting[i] ?? `Winner: ${slotLabel(g.possible[i])}`}</span>
                      )}
                    </div>
                  ))}
                </td>
                <td className="left nowrap">{w.day}</td>
                <td className="left">{g.state === 'post' ? g.detail || 'Final' : w.time}</td>
                <td className="left">{tvOf(g)}</td>
                <td className="left">
                  {g.stadium}
                  <div className="muted tiny">{g.city}</div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {CFP.games.some((g) => g.round === 'r1' && !g.date) && (
        <p className="muted tiny">
          First-round games go in four windows: Fri Dec 18 at {fmtTime(CFP.firstRoundWindows[0].date)} (ESPN), then Sat Dec 19 at{' '}
          {CFP.firstRoundWindows
            .slice(1)
            .map((w) => `${fmtTime(w.date)} (${w.tv})`)
            .join(', ')}
          . The Peach, Rose and Cotton quarterfinals fill the Jan 1 windows at{' '}
          {CFP.jan1Windows.map((w) => `${fmtTime(w.date)} (${w.tv})`).join(', ')}.
        </p>
      )}
    </div>
  )
}

// ---------- the field ----------

function Field({ resolved }) {
  return (
    <div className="cfp-field">
      {CFP.seeds.map((t) => {
        const out = eliminatedIn(resolved, t.seed)
        return (
          <a key={t.id} href={teamHash(t)} className={`cfp-team${out ? ' out' : ''}`} style={{ '--team': t.color }}>
            <span className="cfp-seed big">{t.seed}</span>
            <TeamLogo src={logoOf(t.id)} size={40} />
            <span className="cfp-team-text">
              <strong>{t.name}</strong>
              <span className="muted tiny">
                {t.record} · {t.conf}
                {t.cfpRank ? ` · CFP #${t.cfpRank}` : ''}
              </span>
              {t.champ && <span className="cfp-champ-tag">{t.champ}</span>}
              {t.seed <= 4 && !out && <span className="cfp-bye-tag">First-round bye</span>}
              {out && <span className="cfp-out-tag">Out · {ROUND_LABEL[out.round]}</span>}
            </span>
          </a>
        )
      })}
    </div>
  )
}

// ---------- page ----------

export default function Playoff({ params }) {
  const live = usePlayoffLive()
  const resolved = useMemo(() => resolveBracket(live.data ?? []), [live.data])
  const team = params.team && seedOfId(params.team)

  if (team) return <TeamDeepDive team={team} resolved={resolved} />

  return (
    <div className="cfp">
      <div className="cfp-hero">
        <div>
          <h2>
            🏆 College Football Playoff {CFP.label} <StatusBadge />
          </h2>
          <p className="muted">
            12 teams · first round on campus Dec 18–19 · national championship Mon, Jan 25 at Allegiant Stadium, Las Vegas
          </p>
          {CFP.note && <p className="cfp-note">{CFP.note}</p>}
        </div>
        <Updated updated={live.updated} polling={live.polling} onRefresh={live.refresh} />
      </div>
      {live.loading && <Loading label="Checking ESPN for playoff scores…" />}

      <section className="home-block">
        <Bracket resolved={resolved} />
        <p className="muted tiny">
          Higher seed hosts the first round. Seeds 1–4 have byes and play in a quarterfinal bowl. Tap a team for its deep dive,
          or a game's header for the box score once ESPN posts it. Times are in your time zone.
        </p>
      </section>

      <section className="home-block">
        <h3>The field</h3>
        <Field resolved={resolved} />
      </section>

      <section className="home-block">
        <h3>Every game: dates, kickoffs, TV and sites</h3>
        <ScheduleTable resolved={resolved} />
      </section>

      <p className="muted tiny">
        Sources:{' '}
        {CFP.sources.map((s, i) => (
          <span key={s.url}>
            {i > 0 && ' · '}
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          </span>
        ))}
        . Scores and final kickoff times update from ESPN.
      </p>
    </div>
  )
}

// ---------- team deep dive ----------

const KEY_STATS = [
  { k: 'own.passing.totalPointsPerGame', l: 'Points / game' },
  { k: 'opp.passing.totalPointsPerGame', l: 'Points allowed / game', low: true },
  { k: 'own.passing.yardsPerGame', l: 'Yards / game' },
  { k: 'opp.passing.yardsPerGame', l: 'Yards allowed / game', low: true },
  { k: 'own.passing.passingYardsPerGame', l: 'Passing yards / game' },
  { k: 'own.rushing.rushingYardsPerGame', l: 'Rushing yards / game' },
  { k: 'opp.rushing.rushingYardsPerGame', l: 'Rush yards allowed / game', low: true },
  { k: 'own.miscellaneous.thirdDownConvPct', l: 'Third-down %' },
  { k: 'opp.passing.sacks', l: 'Sacks' },
  { k: 'opp.passing.interceptions', l: 'Interceptions' },
  { k: 'own.defensive.tacklesForLossPerGame', l: 'Tackles for loss / game' },
  { k: 'own.passing.sacks', l: 'Sacks allowed', low: true },
]

function rankOf(rows, k, low, id) {
  const val = (r) => r.stats[k]?.v
  const pool = rows.filter((r) => val(r) != null)
  const mine = pool.find((r) => String(r.team?.id) === String(id))
  if (!mine) return null
  const better = pool.filter((r) => (low ? val(r) < val(mine) : val(r) > val(mine))).length
  return { d: mine.stats[k].d, rank: better + 1, of: pool.length }
}

const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`

function KeyStats({ sport, team }) {
  const { data, loading, error } = useData(() => fetchTeamStats(sport), [sport.id])
  if (loading) return <Loading label="Loading team stats…" />
  if (error || !data) return <p className="muted">ESPN's team stats aren't available right now.</p>
  const field = data.rows.filter((r) => seedOfId(r.team?.id))
  const stats = KEY_STATS.map((s) => ({
    ...s,
    fbs: rankOf(data.rows, s.k, s.low, team.id),
    cfp: rankOf(field, s.k, s.low, team.id),
  })).filter((s) => s.fbs)
  if (!stats.length) return <p className="muted">No season stats from ESPN yet.</p>
  return (
    <div className="cfp-keystats">
      {stats.map((s) => (
        <div key={s.k} className={`cfp-stat${s.fbs.rank <= 10 ? ' best' : ''}`}>
          <span className="label">{s.l}</span>
          <strong>{s.fbs.d}</strong>
          <span className="muted tiny">
            {ordinal(s.fbs.rank)} in FBS{s.cfp ? ` · ${ordinal(s.cfp.rank)} of 12 in field` : ''}
          </span>
        </div>
      ))}
    </div>
  )
}

const PLAYER_BOARDS = [
  {
    role: 'Passing leader',
    sort: 'passing.passingYards',
    category: 'offense:passing',
    line: (s) => `${s('passing.passingYards')} yds · ${s('passing.passingTouchdowns')} TD · ${s('passing.interceptions')} INT · ${s('passing.completionPct')}%`,
  },
  {
    role: 'Rushing leader',
    sort: 'rushing.rushingYards',
    category: 'offense:rushing',
    line: (s) => `${s('rushing.rushingYards')} yds · ${s('rushing.rushingTouchdowns')} TD · ${s('rushing.yardsPerRushAttempt')} per carry`,
  },
  {
    role: 'Receiving leader',
    sort: 'receiving.receivingYards',
    category: 'offense:receiving',
    line: (s) => `${s('receiving.receptions')} rec · ${s('receiving.receivingYards')} yds · ${s('receiving.receivingTouchdowns')} TD`,
  },
  {
    role: 'Leading tackler',
    sort: 'defensive.totalTackles',
    category: 'defense',
    line: (s) => `${s('defensive.totalTackles')} tackles · ${s('defensive.sacks')} sacks`,
  },
  {
    role: 'Sack leader',
    sort: 'defensive.sacks',
    category: 'defense',
    line: (s) => `${s('defensive.sacks')} sacks · ${s('defensive.totalTackles')} tackles`,
  },
]

async function loadKeyPlayers(sport, teamId, lastGameId) {
  const [boards, starter] = await Promise.all([
    Promise.all(
      PLAYER_BOARDS.map((b) =>
        fetchPlayerStats(sport, { sort: b.sort, category: b.category, limit: 400, qualified: false }).catch(() => null),
      ),
    ),
    lastGameId ? fetchGameQB(sport, lastGameId, teamId).catch(() => null) : null,
  ])
  const card = (b, rows, p) => {
    const s = (k) => p.stats[k]?.d ?? '—'
    return { ...b, player: p, text: b.line(s), fbsRank: rows.indexOf(p) + 1 }
  }
  const out = []
  PLAYER_BOARDS.forEach((b, i) => {
    const rows = boards[i]?.rows ?? []
    const mine = rows.filter((r) => String(r.team?.id) === String(teamId))
    if (!mine.length) return
    if (i === 0 && starter) {
      // The starter (most throws in the latest game) leads; the season
      // leader shows too when a starter change left a backup ahead in yards.
      const qb = mine.find((r) => String(r.id) === starter.id)
      out.push(
        qb
          ? card({ ...b, role: 'Starting quarterback' }, rows, qb)
          : { ...b, role: 'Starting quarterback', player: { ...starter, position: 'QB' }, text: 'Started the latest game', fbsRank: 99 },
      )
      if (qb && mine[0] !== qb) out.push(card({ ...b, role: 'Season passing leader' }, rows, mine[0]))
      if (!qb) out.push(card(b, rows, mine[0]))
      return
    }
    out.push(card(b, rows, mine[0]))
  })
  return out
}

function KeyPlayers({ sport, team, games, onPlayer }) {
  const lastGameId = games ? [...games].reverse().find((g) => g.state === 'post')?.id : null
  const { data, loading } = useData(() => loadKeyPlayers(sport, team.id, lastGameId), [sport.id, team.id, lastGameId])
  if (loading) return <Loading label="Finding key players…" />
  if (!data?.length) return <p className="muted">ESPN's player stats aren't available right now.</p>
  return (
    <div className="cfp-players">
      {data.map((k) => (
        <button key={k.role} className="cfp-player" onClick={() => onPlayer(k.player)}>
          <Headshot src={k.player.headshot} name={k.player.name} size={52} />
          <span className="cfp-player-text">
            <span className="label">{k.role}</span>
            <strong>
              {k.player.name}
              <span className="muted">
                {' '}
                {[k.player.jersey && `#${k.player.jersey}`, k.player.position].filter(Boolean).join(' ')}
              </span>
            </strong>
            <span className="tiny">{k.text}</span>
            {k.fbsRank <= 25 && <span className="muted tiny">{ordinal(k.fbsRank)} in FBS</span>}
          </span>
        </button>
      ))}
    </div>
  )
}

function Coach({ sport, team }) {
  const { data, loading } = useData(() => fetchHeadCoach(sport, team.id, CFP.season), [team.id])
  if (loading) return <span className="muted">…</span>
  if (!data) return <span className="muted">—</span>
  return (
    <>
      <strong>{data.name}</strong>
      {(data.seasons || data.career) && (
        <span className="muted tiny">
          {[data.seasons && `${ordinal(data.seasons)} season`, data.career && `${data.career} career`].filter(Boolean).join(' · ')}
        </span>
      )}
    </>
  )
}

function PathToTitle({ team, resolved }) {
  const out = eliminatedIn(resolved, team.seed)
  let steps = pathFor(resolved, team.seed)
  if (out) steps = steps.slice(0, steps.findIndex((s) => s.game?.id === out.id) + 1)
  const champion = resolved.final.winner?.id === team.id
  return (
    <ol className="cfp-path">
      {steps.map((s, i) => {
        if (s.round === 'bye')
          return (
            <li key="bye" className="done">
              <span className="cfp-path-round">First Round</span>
              <div>
                <strong>Bye</strong> as a top-four seed
                <div className="muted tiny">Waits for the winner of No. {9 - team.seed} vs No. {team.seed + 8}</div>
              </div>
            </li>
          )
        const g = s.game
        const w = when(g)
        const played = g.winner && g.teams.some((t) => t?.id === team.id)
        const won = played && g.winner.id === team.id
        const mine = g.teams.findIndex((t) => t?.id === team.id)
        const opp = s.opponents
        return (
          <li key={g.id} className={played ? (won ? 'done won' : 'done lost') : ''}>
            <span className="cfp-path-round">{ROUND_LABEL[g.round]}</span>
            <div>
              <strong>
                {played ? (won ? 'W ' : 'L ') : ''}
                {played && mine >= 0 && `${g.scores[mine]}-${g.scores[1 - mine]} `}
                vs{' '}
                {opp.length === 1 ? (
                  <a href={teamHash(opp[0])} className="team-link">
                    No. {opp[0].seed} {opp[0].name}
                  </a>
                ) : (
                  <span>
                    {opp.length > 2 ? 'one of ' : ''}
                    {opp.map((o, j) => (
                      <span key={o.id}>
                        {j > 0 && (j === opp.length - 1 ? ' or ' : ', ')}
                        <a href={teamHash(o)} className="team-link">
                          No. {o.seed} {o.name}
                        </a>
                      </span>
                    ))}
                  </span>
                )}
              </strong>
              <div className="muted tiny">
                {g.round === 'r1' ? (g.stadium === team.stadium ? 'Home game · ' : 'Road game · ') : `${g.bowl}${g.tbc ? ' (TBC)' : ''} · `}
                {g.stadium}, {g.city}
              </div>
              <div className="tiny">
                {w.day} · {g.state === 'pre' ? w.time : g.detail || 'Final'} · {tvOf(g)}
              </div>
            </div>
          </li>
        )
      })}
      {champion && (
        <li className="done won">
          <span className="cfp-path-round">🏆</span>
          <strong>National champions</strong>
        </li>
      )}
    </ol>
  )
}

function SeasonResults({ sport, team, games }) {
  const us = { id: team.id, name: team.name, logo: logoOf(team.id) }
  if (!games.length) return <p className="muted">No games on ESPN's schedule.</p>
  return (
    <ul className="tc-schedule">
      {games.map((g) => (
        <li
          key={g.id}
          role="button"
          tabIndex={0}
          className="tc-game"
          onClick={() => openGame({ sport: sport.id, id: g.id, away: g.home ? g.opponent : us, home: g.home ? us : g.opponent })}
        >
          <span className="muted when">{fmtDay(g.date)}</span>
          <span className="ha muted">{g.neutral ? 'vs*' : g.home ? 'vs' : '@'}</span>
          <span className="opp">
            <TeamLogo src={g.opponent.logo} size={18} />
            {g.opponent.rank && <span className="rank">{g.opponent.rank}</span>}
            <span>{g.opponent.name}</span>
            {g.note && <span className="muted tiny tc-note">{g.note}</span>}
          </span>
          <span className="res">
            {g.result ? (
              <span className={`r-${g.result}`}>
                {g.result} {g.score}
              </span>
            ) : (
              <span className="muted">{g.detail}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

function TeamDeepDive({ team, resolved }) {
  const sport = sportById('cfb')
  const { data: info } = useData(() => fetchTeam(sport, team.id), [team.id])
  const [player, setPlayer] = useState(null)
  const out = eliminatedIn(resolved, team.seed)
  const record = info?.records.find((r) => r.type === 'total')?.summary ?? team.record
  const conf = info?.records.find((r) => r.type === 'conf')?.summary

  if (player)
    return (
      <div className="cfp">
        <PlayerView sport={sport} player={player} onBack={() => setPlayer(null)} />
      </div>
    )

  return (
    <div className="cfp cfp-dd" style={{ '--team': info?.color ?? team.color }}>
      <a href={buildHash('cfb', 'playoff')} className="link-btn back">
        ‹ Playoff bracket
      </a>
      <div className="cfp-dd-head">
        <span className="cfp-seed huge">{team.seed}</span>
        <img src={logoOf(team.id)} alt="" width={72} height={72} />
        <div>
          <h2>
            {info?.name ?? `${team.name} ${team.nickname}`} <StatusBadge />
          </h2>
          <p className="muted">
            No. {team.seed} seed · {team.conf}
            {team.champ ? ` · ${team.champ}` : ' · at-large'}
            {info?.standing ? ` · ${info.standing}` : ''}
          </p>
          {out ? (
            <span className="cfp-out-tag">Eliminated in the {ROUND_LABEL[out.round].toLowerCase()}</span>
          ) : resolved.final.winner?.id === team.id ? (
            <span className="cfp-champ-tag">🏆 National champions</span>
          ) : null}
        </div>
      </div>

      <div className="tc-stats">
        <div className="tc-big">
          <span className="label">Record</span>
          <strong>{record}</strong>
        </div>
        {conf && (
          <div className="tc-big">
            <span className="label">Conference</span>
            <strong>{conf}</strong>
          </div>
        )}
        {team.cfpRank && (
          <div className="tc-big">
            <span className="label">CFP ranking</span>
            <strong>#{team.cfpRank}</strong>
          </div>
        )}
        {info?.rank && (
          <div className="tc-big">
            <span className="label">{info.rank.poll}</span>
            <strong>#{info.rank.rank}</strong>
          </div>
        )}
        <div className="tc-big cfp-coach">
          <span className="label">Head coach</span>
          <Coach sport={sport} team={team} />
        </div>
        <button className="tc-action" onClick={() => openTeam('cfb', { id: team.id, name: team.name, logo: logoOf(team.id) })}>
          Roster, coaches & more
        </button>
      </div>

      <section className="home-block">
        <h3>Path to the title</h3>
        <PathToTitle team={team} resolved={resolved} />
      </section>

      <section className="home-block">
        <h3>Key stats · {CFP.season} season</h3>
        <KeyStats sport={sport} team={team} />
      </section>

      <section className="home-block">
        <h3>Key players</h3>
        {info ? <KeyPlayers sport={sport} team={team} games={info.games} onPlayer={setPlayer} /> : <Loading label="Finding key players…" />}
      </section>

      <section className="home-block">
        <h3>Schedule & results</h3>
        {info ? <SeasonResults sport={sport} team={team} games={info.games} /> : <Loading label="Loading schedule…" />}
      </section>

      <section className="home-block">
        <h3>Rest of the field</h3>
        <div className="cfp-mini-field">
          {CFP.seeds
            .filter((t) => t.id !== team.id)
            .map((t) => (
              <a key={t.id} href={teamHash(t)} className="chip">
                <span className="cfp-seed sm">{t.seed}</span>
                <TeamLogo src={logoOf(t.id)} size={18} />
                {t.name}
              </a>
            ))}
        </div>
      </section>
    </div>
  )
}
