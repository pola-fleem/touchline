export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const path = typeof req.query?.path === 'string' ? req.query.path : ''
  if (!/^apis\/(site\/v2|v2)\/sports\/soccer\/[a-z0-9.\/-]+$/i.test(path)) {
    return res.status(400).json({ error: 'Invalid ESPN endpoint path' })
  }

  const url = new URL(`https://site.api.espn.com/${path}`)
  for (const [key, value] of Object.entries(req.query || {})) {
    if (key === 'path') continue
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item != null) url.searchParams.append(key, item)
    }
  }

  try {
    const upstream = await fetch(url, { headers: { Accept: 'application/json' } })
    const body = await upstream.text()
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=10')
    return res.status(upstream.status).send(body)
  } catch {
    return res.status(502).json({ error: 'Could not reach ESPN. Please try again shortly.' })
  }
}
