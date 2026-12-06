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
  status: 'projected',
  asOf: '2026-12-06',
  note:
    'Projected field after championship weekend (SI, Dec. 6). The committee reveals the official bracket at noon ET / 11 a.m. CT on Selection Sunday, Dec. 6.',
  sources: [
    { label: 'SI projection', url: 'https://www.si.com/college-football/cfp-bracket-live-projections-championship-weekend-2026' },
    { label: 'CFP schedule (ESPN)', url: 'https://www.espn.com/college-football/story/_/id/48958840/2026-college-football-playoff-bowl-schedule-46-games' },
    { label: 'Committee top 25, Dec. 1', url: 'https://www.espn.com/college-football/story/_/id/50657380/cfp-2026-fifth-committee-top-25-bracket' },
  ],

  // ESPN team ids. record and cfpRank are the fallback when ESPN's feed is down.
  // champ = conference champion (automatic bid). stadium = campus home field,
  // where a first-round game is played if this team is seeds 5–8.
  seeds: [
    { seed: 1, id: '61', name: 'Georgia', nickname: 'Bulldogs', conf: 'SEC', champ: 'SEC champion', record: '12-1', cfpRank: 1, stadium: 'Sanford Stadium', city: 'Athens, Ga.', color: '#ba0c2f' },
    { seed: 2, id: '254', name: 'Utah', nickname: 'Utes', conf: 'Big 12', champ: 'Big 12 champion', record: '13-0', cfpRank: 2, stadium: 'Rice-Eccles Stadium', city: 'Salt Lake City, Utah', color: '#cc0000' },
    { seed: 3, id: '87', name: 'Notre Dame', nickname: 'Fighting Irish', conf: 'FBS Independent', record: '11-1', cfpRank: 4, stadium: 'Notre Dame Stadium', city: 'Notre Dame, Ind.', color: '#0c2340' },
    { seed: 4, id: '154', name: 'Wake Forest', nickname: 'Demon Deacons', conf: 'ACC', champ: 'ACC champion', record: '12-1', cfpRank: 7, stadium: 'Allegacy Federal Credit Union Stadium', city: 'Winston-Salem, N.C.', color: '#9e7e38' },
    { seed: 5, id: '251', name: 'Texas', nickname: 'Longhorns', conf: 'SEC', record: '10-3', cfpRank: 3, stadium: 'Darrell K Royal–Texas Memorial Stadium', city: 'Austin, Texas', color: '#bf5700' },
    { seed: 6, id: '2633', name: 'Tennessee', nickname: 'Volunteers', conf: 'SEC', record: '10-2', cfpRank: 5, stadium: 'Neyland Stadium', city: 'Knoxville, Tenn.', color: '#ff8200' },
    { seed: 7, id: '252', name: 'BYU', nickname: 'Cougars', conf: 'Big 12', record: '10-2', cfpRank: 8, stadium: 'LaVell Edwards Stadium', city: 'Provo, Utah', color: '#002e5d' },
    { seed: 8, id: '2390', name: 'Miami', nickname: 'Hurricanes', conf: 'ACC', record: '11-2', cfpRank: 6, stadium: 'Hard Rock Stadium', city: 'Miami Gardens, Fla.', color: '#f47321' },
    { seed: 9, id: '2641', name: 'Texas Tech', nickname: 'Red Raiders', conf: 'Big 12', record: '11-2', cfpRank: 9, stadium: 'Jones AT&T Stadium', city: 'Lubbock, Texas', color: '#cc0000' },
    { seed: 10, id: '84', name: 'Indiana', nickname: 'Hoosiers', conf: 'Big Ten', champ: 'Big Ten champion', record: '11-2', cfpRank: 11, stadium: 'Memorial Stadium', city: 'Bloomington, Ind.', color: '#990000' },
    { seed: 11, id: '2294', name: 'Iowa', nickname: 'Hawkeyes', conf: 'Big Ten', record: '10-2', cfpRank: 10, stadium: 'Kinnick Stadium', city: 'Iowa City, Iowa', color: '#000000' },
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
    { id: 'r1-8', round: 'r1', seeds: [8, 9], date: null, tv: null },
    { id: 'r1-5', round: 'r1', seeds: [5, 12], date: null, tv: null },
    { id: 'r1-7', round: 'r1', seeds: [7, 10], date: null, tv: null },
    { id: 'r1-6', round: 'r1', seeds: [6, 11], date: null, tv: null },

    { id: 'qf-peach', round: 'qf', bowl: 'Chick-fil-A Peach Bowl', short: 'Peach', seed: 1, from: 'r1-8', date: null, dateHint: '2027-01-01', tv: null, stadium: 'Mercedes-Benz Stadium', city: 'Atlanta, Ga.' },
    { id: 'qf-cotton', round: 'qf', bowl: 'Goodyear Cotton Bowl Classic', short: 'Cotton', seed: 4, from: 'r1-5', date: null, dateHint: '2027-01-01', tv: null, stadium: 'AT&T Stadium', city: 'Arlington, Texas' },
    { id: 'qf-fiesta', round: 'qf', bowl: 'Vrbo Fiesta Bowl', short: 'Fiesta', seed: 2, from: 'r1-7', date: '2026-12-31T00:30:00Z', tv: 'TNT/truTV/HBO Max', stadium: 'State Farm Stadium', city: 'Glendale, Ariz.' },
    { id: 'qf-rose', round: 'qf', bowl: 'Rose Bowl Game', short: 'Rose', seed: 3, from: 'r1-6', date: null, dateHint: '2027-01-01', tv: null, stadium: 'Rose Bowl', city: 'Pasadena, Calif.' },

    { id: 'sf-orange', round: 'sf', bowl: 'Capital One Orange Bowl', short: 'Orange', from: ['qf-peach', 'qf-cotton'], date: '2027-01-15T00:30:00Z', tv: 'TNT/truTV/HBO Max', stadium: 'Hard Rock Stadium', city: 'Miami Gardens, Fla.' },
    { id: 'sf-sugar', round: 'sf', bowl: 'Allstate Sugar Bowl', short: 'Sugar', from: ['qf-fiesta', 'qf-rose'], date: '2027-01-16T00:30:00Z', tv: 'ABC/ESPN', stadium: 'Caesars Superdome', city: 'New Orleans, La.' },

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
  results: {},
}

export const ROUND_LABEL = {
  r1: 'First Round',
  qf: 'Quarterfinal',
  sf: 'Semifinal',
  final: 'National Championship',
}
