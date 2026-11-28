// Site-wide search: every D1 school (across all five sports) and every
// conference, matched by name, nickname, abbreviation or a common alias
// ("UTSA", "University of Texas at San Antonio", "Roadrunners", "San Antonio").
import { SPORTS, conferencesOf, fetchTeams } from './api.js'

// Words that don't help tell schools apart ("University of Texas at San Antonio").
const STOP = new Set(['university', 'univ', 'of', 'at', 'the', 'college', 'and', 'in', 'conference', 'athletic', 'athletics'])

/** Lowercase words, punctuation gone, "St." spelled out. */
export const norm = (s) =>
  (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' ')
    .replace(/[''`]/g, '')
    .replace(/\bst\b\.?/g, 'state')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const words = (s) => {
  const all = norm(s).split(' ').filter(Boolean)
  const kept = all.filter((w) => !STOP.has(w))
  return kept.length ? kept : all
}

// Other names people use for schools whose ESPN name is an abbreviation (or
// vice versa). Keyed by ESPN's location name.
const SCHOOL_ALIASES = {
  UTSA: ['University of Texas at San Antonio', 'UT San Antonio', 'Texas San Antonio'],
  UTEP: ['University of Texas at El Paso', 'UT El Paso', 'Texas El Paso'],
  'UT Arlington': ['UTA', 'University of Texas at Arlington', 'Texas Arlington'],
  'UT Rio Grande Valley': ['UTRGV', 'University of Texas Rio Grande Valley', 'Texas Rio Grande Valley'],
  'UT Martin': ['UTM', 'University of Tennessee at Martin', 'Tennessee Martin'],
  Texas: ['UT', 'UT Austin', 'University of Texas at Austin'],
  'Texas A&M': ['TAMU', 'A&M', 'Aggies'],
  'Texas A&M-Corpus Christi': ['TAMUCC', 'Corpus Christi', 'A&M Corpus Christi'],
  'East Texas A&M': ['Texas A&M-Commerce', 'A&M Commerce', 'Commerce'],
  UCF: ['University of Central Florida', 'Central Florida'],
  'South Florida': ['USF'],
  USC: ['University of Southern California', 'Southern California', 'Southern Cal'],
  LSU: ['Louisiana State University', 'Louisiana State'],
  SMU: ['Southern Methodist University', 'Southern Methodist'],
  TCU: ['Texas Christian University', 'Texas Christian'],
  BYU: ['Brigham Young University', 'Brigham Young'],
  UNLV: ['University of Nevada, Las Vegas', 'Nevada Las Vegas', 'Las Vegas'],
  UAB: ['University of Alabama at Birmingham', 'Alabama Birmingham'],
  UCLA: ['University of California, Los Angeles', 'California Los Angeles'],
  UConn: ['Connecticut', 'University of Connecticut'],
  Massachusetts: ['UMass', 'University of Massachusetts', 'UMass Amherst'],
  'UMass Lowell': ['Massachusetts Lowell'],
  UMBC: ['University of Maryland, Baltimore County', 'Maryland Baltimore County'],
  'North Carolina': ['UNC', 'Carolina', 'Tar Heels'],
  'NC State': ['North Carolina State', 'NCSU'],
  VCU: ['Virginia Commonwealth University', 'Virginia Commonwealth'],
  VMI: ['Virginia Military Institute'],
  'Virginia Tech': ['VT', 'Virginia Polytechnic Institute', 'Hokies'],
  'Georgia Tech': ['GT', 'Georgia Institute of Technology'],
  'Northern Iowa': ['UNI'],
  UIC: ['University of Illinois Chicago', 'Illinois Chicago'],
  'IU Indianapolis': ['IUPUI', 'IU Indy'],
  'Long Island University': ['LIU'],
  NJIT: ['New Jersey Institute of Technology'],
  'Florida International': ['FIU'],
  'Florida Atlantic': ['FAU'],
  'Florida Gulf Coast': ['FGCU'],
  'Florida A&M': ['FAMU'],
  'Florida State': ['FSU', 'Seminoles'],
  Florida: ['UF', 'Gators'],
  'East Tennessee State': ['ETSU'],
  'Middle Tennessee': ['MTSU', 'Middle Tennessee State'],
  'SIU Edwardsville': ['SIUE', 'Southern Illinois Edwardsville'],
  'Southern Illinois': ['SIU'],
  'UNC Wilmington': ['UNCW', 'North Carolina Wilmington'],
  'UNC Greensboro': ['UNCG', 'North Carolina Greensboro'],
  'UNC Asheville': ['UNCA', 'North Carolina Asheville'],
  Charlotte: ['UNC Charlotte', 'North Carolina Charlotte'],
  'UC Santa Barbara': ['UCSB', 'California Santa Barbara', 'Santa Barbara'],
  'UC Davis': ['UCD', 'California Davis'],
  'UC Irvine': ['UCI', 'California Irvine'],
  'UC Riverside': ['UCR', 'California Riverside'],
  'UC San Diego': ['UCSD', 'California San Diego'],
  California: ['Cal', 'Berkeley', 'UC Berkeley', 'California Berkeley'],
  'Ole Miss': ['Mississippi', 'University of Mississippi'],
  Pittsburgh: ['Pitt'],
  Pennsylvania: ['Penn'],
  'Penn State': ['PSU', 'Pennsylvania State'],
  'UL Monroe': ['ULM', 'Louisiana Monroe'],
  Louisiana: ['UL Lafayette', 'Louisiana Lafayette', 'Ragin Cajuns'],
  'Louisiana Tech': ['La Tech'],
  'Southern Miss': ['Southern Mississippi', 'USM'],
  'App State': ['Appalachian State', 'ASU Mountaineers'],
  'Coastal Carolina': ['CCU'],
  'James Madison': ['JMU'],
  'Old Dominion': ['ODU'],
  'East Carolina': ['ECU'],
  'North Texas': ['UNT'],
  'San José State': ['SJSU', 'San Jose State'],
  'San Diego State': ['SDSU'],
  'South Dakota State': ['SDSU', 'Jacks'],
  'North Dakota State': ['NDSU'],
  'North Dakota': ['UND'],
  'Cal State Northridge': ['CSUN', 'Northridge'],
  'Cal State Bakersfield': ['CSUB', 'Bakersfield'],
  'Cal State Fullerton': ['CSUF', 'Fullerton'],
  'Long Beach State': ['LBSU', 'Cal State Long Beach', 'CSULB'],
  'Loyola Marymount': ['LMU'],
  'Stephen F. Austin': ['SFA'],
  'Sam Houston': ['SHSU', 'Sam Houston State'],
  'Incarnate Word': ['UIW'],
  'LSU New Orleans': ['New Orleans', 'UNO', 'University of New Orleans'],
  'Maryland Eastern Shore': ['UMES'],
  'Arkansas-Pine Bluff': ['UAPB', 'Arkansas Pine Bluff'],
  'Mississippi Valley State': ['MVSU'],
  'North Carolina Central': ['NCCU'],
  'North Carolina A&T': ['NC A&T', 'NCAT'],
  'Bethune-Cookman': ['BCU'],
  'South Carolina State': ['SCSU', 'SC State'],
  Chattanooga: ['UTC', 'Tennessee Chattanooga'],
  'North Florida': ['UNF'],
  'Eastern Kentucky': ['EKU'],
  'Western Kentucky': ['WKU'],
  'Northern Kentucky': ['NKU'],
  'Eastern Illinois': ['EIU'],
  'Western Illinois': ['WIU'],
  'Kansas City': ['UMKC', 'Missouri Kansas City'],
  'Ohio State': ['OSU', 'Buckeyes'],
  'Oklahoma State': ['OSU', 'Okie State'],
  'Oregon State': ['OSU'],
  Georgia: ['UGA'],
  Kentucky: ['UK'],
  Virginia: ['UVA'],
  Washington: ['UW', 'UDub'],
  'Arizona State': ['ASU'],
  Kansas: ['KU'],
  'Kansas State': ['K-State', 'KSU'],
  'Iowa State': ['ISU'],
  'Michigan State': ['MSU'],
  'Mississippi State': ['MSU', 'Miss State'],
  'Notre Dame': ['ND'],
  'Boston College': ['BC'],
  'West Virginia': ['WVU'],
  'George Washington': ['GW', 'GWU'],
  'Saint Louis': ['SLU', 'St Louis'],
  "Saint Joseph's": ['St Josephs', 'SJU'],
  "Saint Mary's": ['St Marys', 'SMC'],
  'Rhode Island': ['URI'],
  Villanova: ['Nova'],
  Gonzaga: ['Zags'],
  Alabama: ['Bama'],
  Syracuse: ['Cuse'],
  Missouri: ['Mizzou'],
  Miami: ['Miami FL', 'The U', 'Miami Florida'],
  'Miami (OH)': ['Miami Ohio', 'Miami University'],
  "Hawai'i": ['Hawaii', 'UH'],
  'Texas State': ['TXST'],
  'Texas Tech': ['TTU'],
  'SE Louisiana': ['Southeastern Louisiana', 'SELA'],
  'Central Connecticut': ['CCSU', 'Central Connecticut State'],
  'Southern Utah': ['SUU'],
  'Utah Tech': ['Dixie State'],
  'Utah Valley': ['UVU'],
  'Grand Canyon': ['GCU'],
  'Abilene Christian': ['ACU'],
  'Tarleton State': ['Tarleton'],
  'Houston Christian': ['HCU', 'Houston Baptist'],
  'Fairleigh Dickinson': ['FDU'],
  'Purdue Fort Wayne': ['PFW', 'Fort Wayne'],
  Omaha: ['Nebraska Omaha', 'UNO Mavericks'],
  'Queens University': ['Queens'],
  'Little Rock': ['UALR', 'Arkansas Little Rock'],
  'Texas Southern': ['TSU'],
  'Tennessee State': ['TSU'],
  Southern: ['Southern University', 'SU Jaguars'],
  'Alabama A&M': ['AAMU'],
  'Alabama State': ['ASU Hornets'],
  'Prairie View A&M': ['PVAMU', 'Prairie View'],
  'Jackson State': ['JSU'],
  'Jacksonville State': ['JSU', 'Jax State'],
  'Morgan State': ['MSU Bears'],
  'Delaware State': ['DSU'],
  'Norfolk State': ['NSU'],
  'Coppin State': ['Coppin'],
  'Howard': ['HU'],
}

const CONF_ALIASES = {
  SEC: ['Southeastern Conference', 'Southeastern'],
  ACC: ['Atlantic Coast Conference', 'Atlantic Coast'],
  'Big Ten': ['B1G', 'Big 10'],
  'Big 12': ['Big XII', 'Big Twelve'],
  'Pac-12': ['Pacific 12', 'Pac 12', 'Pac12', 'Pacific-12'],
  American: ['American Athletic Conference', 'AAC', 'American Athletic'],
  'Conference USA': ['CUSA', 'C-USA', 'C USA'],
  MAC: ['Mid-American Conference', 'Mid American'],
  'Mountain West': ['MWC', 'Mountain West Conference'],
  'Sun Belt': ['Sun Belt Conference', 'SBC'],
  'FBS Independents': ['Independents', 'Independent'],
  'FCS Independents': ['Independents', 'Independent'],
  'Big Sky': ['Big Sky Conference'],
  CAA: ['Colonial Athletic Association', 'Colonial', 'Coastal Athletic Association'],
  'Ivy League': ['Ivy'],
  MEAC: ['Mid-Eastern Athletic Conference', 'Mid Eastern'],
  MVFC: ['Missouri Valley Football Conference', 'Missouri Valley Football', 'Valley Football'],
  NEC: ['Northeast Conference', 'Northeast'],
  OVC: ['Ohio Valley Conference', 'Ohio Valley'],
  Patriot: ['Patriot League'],
  'Patriot League': ['Patriot'],
  Pioneer: ['Pioneer Football League', 'PFL'],
  SWAC: ['Southwestern Athletic Conference', 'Southwestern'],
  Southern: ['SoCon', 'Southern Conference'],
  Southland: ['Southland Conference'],
  UAC: ['United Athletic Conference', 'WAC', 'Western Athletic Conference', 'ASUN-WAC'],
  'America East': ['AE', 'America East Conference'],
  ASUN: ['Atlantic Sun', 'A-Sun', 'Atlantic Sun Conference'],
  'Atlantic 10': ['A-10', 'A10', 'Atlantic Ten'],
  'Big East': ['Big East Conference'],
  'Big South': ['Big South Conference'],
  'Big West': ['Big West Conference'],
  'Horizon League': ['Horizon'],
  'Metro Atlantic (MAAC)': ['MAAC', 'Metro Atlantic Athletic Conference'],
  'Missouri Valley': ['MVC', 'Missouri Valley Conference', 'The Valley'],
  'Summit League': ['Summit'],
  WCC: ['West Coast Conference', 'West Coast'],
  'NCAA Division II': ['D2', 'Division 2', 'DII'],
  'NCAA Division III': ['D3', 'Division 3', 'DIII'],
}

// ---------- index ----------

let indexPromise = null

async function bakedTeams() {
  try {
    const r = await fetch('./data/teams.json')
    return r.ok ? (await r.json()).sports ?? {} : {}
  } catch {
    return {}
  }
}

/**
 * Every school (one entry per school, holding its team in each sport) and
 * every conference. The full team list is baked at deploy time
 * (scripts/build-teams.mjs); standings fill in if that file is missing.
 */
export function loadSearchIndex() {
  indexPromise ??= (async () => {
    const baked = await bakedTeams()
    const perSport = await Promise.all(
      SPORTS.map(async (sport) => {
        const rows = (baked[sport.id] ?? []).map(([id, location, nickname, abbr, short, logo, color, confId]) => ({
          id,
          location,
          nickname,
          abbr,
          short,
          logo,
          color,
          confId,
        }))
        const have = new Set(rows.map((t) => t.id))
        // Top up from standings (and stand in for the baked list if it's missing).
        if (rows.length < 100) {
          try {
            for (const t of await fetchTeams(sport)) {
              const id = String(t.id)
              if (have.has(id)) continue
              have.add(id)
              const nickname = t.fullName && t.name && t.fullName.startsWith(t.name) ? t.fullName.slice(t.name.length).trim() : ''
              const confId = sport.leagues.find((l) => l.label === t.conference || l.label.startsWith(`${t.conference} `))?.id
              rows.push({ id, location: t.name, nickname, abbr: t.abbr ?? '', short: t.name, logo: t.logo, confId })
            }
          } catch {
            /* standings unavailable: use what we have */
          }
        }
        return { sport, rows }
      }),
    )
    const schools = new Map()
    for (const { sport, rows } of perSport) {
      for (const t of rows) {
        const k = norm(t.location)
        if (!k) continue
        let s = schools.get(k)
        if (!s) {
          s = { key: k, name: t.location, nickname: t.nickname, logo: t.logo, color: t.color, teams: {}, names: new Set() }
          schools.set(k, s)
        }
        s.teams[sport.id] = { id: t.id, name: t.location, fullName: `${t.location} ${t.nickname}`.trim(), logo: t.logo, confId: t.confId }
        s.logo ||= t.logo
        if (!s.conf) {
          const league = sport.leagues.find((l) => l.id === String(t.confId))
          if (league) s.conf = { sport: sport.id, id: league.id, label: league.label }
        }
        for (const n of [t.location, t.nickname, `${t.location} ${t.nickname}`, t.abbr, t.short]) if (n) s.names.add(n)
      }
    }
    for (const s of schools.values()) {
      for (const a of SCHOOL_ALIASES[s.name] ?? []) s.names.add(a)
      s.terms = [...s.names].map(prep)
      s.primary = prep(s.name)
    }

    // Conferences: one entry per name, with the sports it plays in.
    const confs = new Map()
    for (const sport of SPORTS) {
      for (const l of conferencesOf(sport)) {
        const label = l.label
        let c = confs.get(label)
        if (!c) {
          c = { label, sports: [] }
          confs.set(label, c)
        }
        c.sports.push({ sport: sport.id, id: l.id })
      }
    }
    for (const c of confs.values()) {
      c.terms = [c.label, ...(CONF_ALIASES[c.label] ?? [])].map(prep)
      c.primary = prep(c.label)
    }
    return { schools: [...schools.values()], conferences: [...confs.values()] }
  })().catch((err) => {
    indexPromise = null
    throw err
  })
  return indexPromise
}

/** Every D1 team in one sport, for pickers: { id, name, fullName, logo, conference }. */
export async function teamsForSport(sportId) {
  const index = await loadSearchIndex()
  return index.schools
    .filter((s) => s.teams[sportId])
    .map((s) => ({ ...s.teams[sportId], conference: s.conf?.label ?? '' }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
}

// ---------- matching ----------

function prep(s) {
  const w = words(s)
  return { text: w.join(' '), words: w, flat: w.join('') }
}

/** How well one name matches the query (0 = not at all). */
function scoreTerm(term, q) {
  if (!term.text) return 0
  if (term.text === q.text || term.flat === q.flat) return 100
  if (term.text.startsWith(q.text)) return 80
  // Every query word starts some word of the name: "tex san ant".
  if (q.words.every((qw) => term.words.some((w) => w.startsWith(qw)))) return 65
  // Run-together text ("texasam"); short queries would match across words.
  if (q.flat.length >= 4 && term.flat.includes(q.flat)) return 45
  return 0
}

function best(entry, q) {
  let top = 0
  for (const t of entry.terms) top = Math.max(top, scoreTerm(t, q))
  // The school's own name outranks an alias match at the same level.
  if (top && scoreTerm(entry.primary, q) === top) top += 5
  return top
}

/** Schools and conferences matching the query, best first. */
export function searchIndex(index, query, { schools = 8, conferences = 4 } = {}) {
  const q = prep(query)
  if (!q.flat) return { schools: [], conferences: [], confFirst: false }
  let top = { schools: 0, conferences: 0 }
  const rank = (list, n, kind) =>
    list
      .map((e) => ({ e, s: best(e, q) }))
      .filter((x) => x.s > 0)
      .sort(
        (a, b) =>
          b.s - a.s ||
          Object.keys(b.e.teams ?? {}).length - Object.keys(a.e.teams ?? {}).length ||
          (a.e.name ?? a.e.label).length - (b.e.name ?? b.e.label).length,
      )
      .slice(0, n)
      .map((x, i) => (i === 0 && (top[kind] = x.s), x.e))
  const out = { schools: rank(index.schools, schools, 'schools'), conferences: rank(index.conferences, conferences, 'conferences') }
  // "SEC" or "Big Ten": the conference is what you meant.
  return { ...out, confFirst: top.conferences > top.schools || (out.conferences.length > 0 && /\bconf/i.test(query)) }
}

/** Does a single team (from any team list) match a search box query? */
export function teamMatches(team, query) {
  const raw = query.trim().toLowerCase()
  if (!raw) return true
  if (`${team.name} ${team.fullName} ${team.abbr ?? ''}`.toLowerCase().includes(raw)) return true
  const q = prep(query)
  if (!q.flat) return false
  const names = [team.name, team.fullName, team.abbr, team.location, ...(SCHOOL_ALIASES[team.name] ?? []), ...(SCHOOL_ALIASES[team.location] ?? [])]
  return names.some((n) => n && scoreTerm(prep(n), q) > 0)
}
