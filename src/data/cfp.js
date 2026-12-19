// The 2026–27 College Football Playoff: the 12-team field, the bracket, and
// every game's date, kickoff, TV and site. This is the one file to edit when
// the field or schedule changes; the Playoff tab and every team deep dive
// read from it. Scores, winners and any times ESPN posts later fill in live
// from ESPN's postseason scoreboard (see fetchPlayoffLive in api.js).
//
// status: 'projected' until the committee's bracket is out, then 'official'.
// Times are UTC instants; the app shows them in the viewer's own time zone.

export const CFP = {
  season: 2026,
  label: '2026–27',
  status: 'official',
  asOf: '2026-12-19',
  note:
    'Official field and seeds, announced Dec. 6. First-round TV windows and every quarterfinal bowl, date and network are set. Orange and Sugar Bowl semifinal pairings marked “TBC” are the expected placements.',
  sources: [
    { label: 'NCAA.com bracket & scores', url: 'https://www.ncaa.com/news/football/article/2026-12-18/college-football-playoff-bracket-schedule-scores-rankings' },
    { label: 'NCAA.com bracket (Dec. 6)', url: 'https://www.ncaa.com/news/football/article/2026-12-06/college-football-playoff-bracket-schedule-rankings-seeds' },
    { label: 'NBC DFW bracket', url: 'https://www.nbcdfw.com/news/sports/ncaaf/college-football-playoff-bracket-seeds-matchups-bowl-games-2026-27/4114876/' },
    { label: 'CFP schedule (ESPN)', url: 'https://www.espn.com/college-football/story/_/id/48958840/2026-college-football-playoff-bowl-schedule-46-games' },
    { label: 'Bowl picks (CBS)', url: 'https://www.cbssports.com/college-football/news/college-football-playoff-live-updates-rankings-bracket-2026-bowl-games/live/' },
  ],

  // ESPN team ids. record is the fallback (cfpRank: the committee's final ranking, when known) when ESPN's feed is down.
  // champ = conference champion (automatic bid). stadium = campus home field,
  // where a first-round game is played if this team is seeds 5–8.
  seeds: [
    { seed: 1, id: '61', name: 'Georgia', nickname: 'Bulldogs', conf: 'SEC', champ: 'SEC champion', record: '12-1', cfpRank: null, stadium: 'Sanford Stadium', city: 'Athens, Ga.', color: '#ba0c2f' },
    { seed: 2, id: '254', name: 'Utah', nickname: 'Utes', conf: 'Big 12', champ: 'Big 12 champion', record: '13-0', cfpRank: null, stadium: 'Rice-Eccles Stadium', city: 'Salt Lake City, Utah', color: '#cc0000' },
    { seed: 3, id: '87', name: 'Notre Dame', nickname: 'Fighting Irish', conf: 'FBS Independent', record: '11-1', cfpRank: null, stadium: 'Notre Dame Stadium', city: 'Notre Dame, Ind.', color: '#0c2340' },
    { seed: 4, id: '154', name: 'Wake Forest', nickname: 'Demon Deacons', conf: 'ACC', champ: 'ACC champion', record: '12-1', cfpRank: null, stadium: 'Allegacy Federal Credit Union Stadium', city: 'Winston-Salem, N.C.', color: '#9e7e38' },
    { seed: 5, id: '251', name: 'Texas', nickname: 'Longhorns', conf: 'SEC', record: '10-3', cfpRank: null, stadium: 'Darrell K Royal–Texas Memorial Stadium', city: 'Austin, Texas', color: '#bf5700' },
    { seed: 6, id: '2633', name: 'Tennessee', nickname: 'Volunteers', conf: 'SEC', record: '10-2', cfpRank: null, stadium: 'Neyland Stadium', city: 'Knoxville, Tenn.', color: '#ff8200' },
    { seed: 7, id: '2390', name: 'Miami', nickname: 'Hurricanes', conf: 'ACC', record: '11-2', cfpRank: null, stadium: 'Hard Rock Stadium', city: 'Miami Gardens, Fla.', color: '#f47321' },
    { seed: 8, id: '252', name: 'BYU', nickname: 'Cougars', conf: 'Big 12', record: '10-2', cfpRank: null, stadium: 'LaVell Edwards Stadium', city: 'Provo, Utah', color: '#002e5d' },
    { seed: 9, id: '84', name: 'Indiana', nickname: 'Hoosiers', conf: 'Big Ten', champ: 'Big Ten champion', record: '11-2', cfpRank: null, stadium: 'Memorial Stadium', city: 'Bloomington, Ind.', color: '#990000' },
    { seed: 10, id: '2641', name: 'Texas Tech', nickname: 'Red Raiders', conf: 'Big 12', record: '11-2', cfpRank: null, stadium: 'Jones AT&T Stadium', city: 'Lubbock, Texas', color: '#cc0000' },
    { seed: 11, id: '2294', name: 'Iowa', nickname: 'Hawkeyes', conf: 'Big Ten', record: '10-2', cfpRank: null, stadium: 'Kinnick Stadium', city: 'Iowa City, Iowa', color: '#000000' },
    { seed: 12, id: '68', name: 'Boise State', nickname: 'Broncos', conf: 'Pac-12', champ: 'Pac-12 champion', record: '11-2', cfpRank: null, stadium: 'Albertsons Stadium', city: 'Boise, Idaho', color: '#0033a0' },
  ],

  // The bracket. First-round games are at the higher seed's stadium. The
  // committee slots first-round games into the four TV windows below on
  // Selection Sunday; until then a first-round game has no time of its own.
  // A quarterfinal's top seed waits for the winner of its first-round game.
  firstRoundWindows: [
    { date: '2026-12-19T01:00:00Z', tv: 'ESPN' },
    { date: '2026-12-19T17:00:00Z', tv: 'ABC/ESPN' },
    { date: '2026-12-19T20:30:00Z', tv: 'TNT/truTV/HBO Max' },
    { date: '2026-12-20T00:30:00Z', tv: 'TNT/truTV/HBO Max' },
  ],
  games: [
    { id: 'r1-8', round: 'r1', seeds: [8, 9], date: '2026-12-19T01:00:00Z', tv: 'ESPN' },
    { id: 'r1-5', round: 'r1', seeds: [5, 12], date: '2026-12-19T20:30:00Z', tv: 'TNT/truTV/HBO Max' },
    { id: 'r1-7', round: 'r1', seeds: [7, 10], date: '2026-12-20T00:30:00Z', tv: 'TNT/truTV/HBO Max' },
    { id: 'r1-6', round: 'r1', seeds: [6, 11], date: '2026-12-19T17:00:00Z', tv: 'ABC/ESPN' },

    { id: 'qf-peach', round: 'qf', bowl: 'Chick-fil-A Peach Bowl', short: 'Peach', seed: 1, from: 'r1-8', date: '2027-01-01T21:00:00Z', tv: 'ABC/ESPN', stadium: 'Mercedes-Benz Stadium', city: 'Atlanta, Ga.' },
    { id: 'qf-rose', round: 'qf', bowl: 'Rose Bowl Game', short: 'Rose', seed: 4, from: 'r1-5', date: '2027-01-02T01:00:00Z', tv: 'ESPN', stadium: 'Rose Bowl', city: 'Pasadena, Calif.' },
    { id: 'qf-fiesta', round: 'qf', bowl: 'Vrbo Fiesta Bowl', short: 'Fiesta', seed: 2, from: 'r1-7', date: '2026-12-31T00:30:00Z', tv: 'TNT/truTV/HBO Max', stadium: 'State Farm Stadium', city: 'Glendale, Ariz.' },
    { id: 'qf-cotton', round: 'qf', bowl: 'Goodyear Cotton Bowl Classic', short: 'Cotton', seed: 3, from: 'r1-6', date: '2027-01-01T17:00:00Z', tv: 'TNT/truTV/HBO Max', stadium: 'AT&T Stadium', city: 'Arlington, Texas' },

    { id: 'sf-orange', round: 'sf', bowl: 'Capital One Orange Bowl', short: 'Orange', from: ['qf-peach', 'qf-rose'], tbc: true, date: '2027-01-15T00:30:00Z', tv: 'TNT/truTV/HBO Max', stadium: 'Hard Rock Stadium', city: 'Miami Gardens, Fla.' },
    { id: 'sf-sugar', round: 'sf', bowl: 'Allstate Sugar Bowl', short: 'Sugar', from: ['qf-fiesta', 'qf-cotton'], tbc: true, date: '2027-01-16T00:30:00Z', tv: 'ABC/ESPN', stadium: 'Caesars Superdome', city: 'New Orleans, La.' },

    { id: 'final', round: 'final', bowl: 'CFP National Championship', short: 'Title', from: ['sf-orange', 'sf-sugar'], date: '2027-01-26T00:30:00Z', tv: 'ABC/ESPN', stadium: 'Allegiant Stadium', city: 'Las Vegas, Nev.' },
  ],

  // The three Jan. 1 quarterfinal windows, before each bowl is placed in one.
  jan1Windows: [
    { date: '2027-01-01T17:00:00Z', tv: 'TNT/truTV/HBO Max' },
    { date: '2027-01-01T21:00:00Z', tv: 'ABC/ESPN' },
    { date: '2027-01-02T01:00:00Z', tv: 'ESPN' },
  ],

  // Optional manual results, used only when ESPN's feed doesn't have a game:
  // { 'r1-5': { winner: '251', score: '31-17' } }
  results: {
    'r1-8': { winner: '252', score: '31-21' }, // Fri. Dec. 18: BYU 31, Indiana 21
  },
}

export const ROUND_LABEL = {
  r1: 'First Round',
  qf: 'Quarterfinal',
  sf: 'Semifinal',
  final: 'National Championship',
}
