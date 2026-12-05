import { useEffect, useState } from 'react'
const TSDB = 'https://www.thesportsdb.com/api/v1/json/123'
const espnUrl = (path, params = {}) => '/api/espn?' + new URLSearchParams({ path, ...params })
const cache = new Map()
// Stable feeds stay cached; live feeds pass a short expiration.
function cached(url, ttlMs = null) {
  const current = cache.get(url)
  if (current && (current.expiresAt === Infinity || current.expiresAt > Date.now())) return current.promise
  const item = { expiresAt: Infinity, promise: null }
  item.promise = fetch(url).then(r => {
    if (r.status === 429) throw new Error('Rate limit reached. Wait a minute and try again.')
    if (!r.ok) throw new Error(`Request failed (${r.status})`)
    const contentType = r.headers.get('content-type') || ''
    if (!contentType.includes('json')) throw new Error('Sports feed returned HTML instead of JSON. Redeploy the latest project files, including api/espn.js.')
    return r.json()
  }).then(data => {
    item.expiresAt = ttlMs === null ? Infinity : Date.now() + ttlMs
    return data
  }).catch(e => {
    if (cache.get(url) === item) cache.delete(url)
    throw e
  })
  cache.set(url, item)
  return item.promise
}
export const img = (u, size = 'small') => (u ? `${u}/${size}` : null)
export const LEAGUES = [
  { code: 'eng.1', name: 'Premier League' }, { code: 'esp.1', name: 'La Liga' }, { code: 'ger.1', name: 'Bundesliga' },
  { code: 'ita.1', name: 'Serie A' }, { code: 'fra.1', name: 'Ligue 1' }, { code: 'uefa.champions', name: 'Champions League' },
]
const ymd = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
const flat = a => (a || []).flatMap(x => (x.items ? x.items : [x]))

// ESPN public feed (unofficial): standings, scores, teams, rosters, match summaries
export const espn = {
  standings: l => cached(espnUrl(`apis/v2/sports/soccer/${l}/standings`), 45000).then(d => {
    const collect = node => [...(node.standings?.entries || []), ...(node.children || []).flatMap(collect)]
    return collect(d)
  }),
  recentEvents: async l => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const requests = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today); date.setDate(date.getDate() - (6 - i))
      return cached(espnUrl(`apis/site/v2/sports/soccer/${l}/scoreboard`, { dates: ymd(date), limit: 200 }), 45000)
    })
    const days = await Promise.all(requests)
    const events = days.flatMap(day => day.events || [])
    return [...new Map(events.map(event => [event.id, event])).values()]
  },
  recent: l => espn.recentEvents(l).then(events => events.map(norm)),
  today: (l, date = new Date()) => {
    const key = typeof date === 'string' ? date.replaceAll('-', '') : ymd(date)
    return cached(espnUrl(`apis/site/v2/sports/soccer/${l}/scoreboard`, { dates: key, limit: 200 }), 10000).then(d => (d.events || []).map(norm))
  },
  team: (l, id) => cached(espnUrl(`apis/site/v2/sports/soccer/${l}/teams/${id}`)).then(d => d.team),
  roster: (l, id) => cached(espnUrl(`apis/site/v2/sports/soccer/${l}/teams/${id}/roster`)).then(d => flat(d.athletes)),
  schedule: (l, id) => cached(espnUrl(`apis/site/v2/sports/soccer/${l}/teams/${id}/schedule`)).then(d => (d.events || []).map(norm)),
  summary: (l, id) => cached(espnUrl(`apis/site/v2/sports/soccer/${l}/summary`, { event: id }), 10000),
  news: l => cached(espnUrl(`apis/site/v2/sports/soccer/${l}/news`)).then(d => d.articles || []),
}
// Flatten an ESPN event into one simple shape (scores are strings or {displayValue})
export function norm(ev) {
  const c = ev.competitions?.[0] || {}
  const status = c.status || ev.status || {}
  const side = h => {
    const x = (c.competitors || []).find(t => t.homeAway === h) || {}, t = x.team || {}
    return { id: t.id, name: t.displayName || t.name, short: t.shortDisplayName || t.displayName, logo: t.logo || t.logos?.[0]?.href, score: x.score?.displayValue ?? x.score }
  }
  const st = status.type || {}
  const phase = st.shortDetail || st.detail
  const clockMinute = Number.parseInt(status.displayClock, 10)
  const isBreak = /half.?time|break|full time/i.test(phase || '')
  const label = st.state === 'in' && !isBreak && Number.isFinite(clockMinute)
    ? `${clockMinute}′` : phase || status.displayClock
  return { id: ev.id, date: ev.date, state: st.state, done: !!st.completed, label, home: side('home'), away: side('away'), venue: c.venue?.fullName }
}
// Top scorers computed from the season's goal events
export function topScorers(events) {
  const m = new Map()
  for (const ev of events) {
    const c = ev.competitions?.[0]
    for (const d of c?.details || []) {
      const t = (d.type?.text || '').toLowerCase()
      if (!(d.scoringPlay || t.includes('goal')) || d.ownGoal || t.includes('own')) continue
      const a = d.athletesInvolved?.[0]; if (!a) continue
      const team = (c.competitors || []).find(x => x.team?.id === d.team?.id)?.team
      const k = a.id || a.displayName
      const r = m.get(k) || { name: a.displayName, team: team?.displayName, logo: team?.logo, goals: 0 }
      r.goals++; m.set(k, r)
    }
  }
  return [...m.values()].sort((a, b) => b.goals - a.goals).slice(0, 10)
}
export const stat = (e, n) => e.stats?.find(s => s.name === n)
// TheSportsDB: player photos, bio, honours
export const tsdb = {
  search: name => cached(`${TSDB}/searchplayers.php?p=${encodeURIComponent(name.replace(/\s+/g, '_'))}`).then(d => d.player || []),
  player: id => cached(`${TSDB}/lookupplayer.php?id=${id}`).then(d => d.players?.[0]),
  honours: id => cached(`${TSDB}/lookuphonours.php?id=${id}`).then(d => d.honours || []).catch(() => []),
}
export function useAsync(fn, deps) {
  const [s, set] = useState({ data: null, loading: true, error: null })
  useEffect(() => {
    let live = true
    set(x => ({ ...x, loading: true, error: null }))
    fn().then(data => live && set({ data, loading: false, error: null }))
        .catch(error => live && set({ data: null, loading: false, error }))
    return () => { live = false }
  }, deps) // eslint-disable-line
  return s
}
export function usePolling(fn, deps, interval = 60000) {
  const [s, set] = useState({ data: null, loading: true, error: null })
  useEffect(() => {
    let live = true, running = false
    const load = async () => {
      if (running) return
      running = true
      try {
        const data = await fn()
        if (live) set({ data, loading: false, error: null })
      } catch (error) {
        if (live) set(previous => ({ ...previous, loading: false, error }))
      } finally { running = false }
    }
    set(previous => ({ ...previous, loading: previous.data === null, error: null }))
    load()
    const timer = setInterval(load, interval)
    return () => { live = false; clearInterval(timer) }
  }, [...deps, interval]) // eslint-disable-line
  return s
}
export const fmtDate = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
export const fmtTime = d => d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
