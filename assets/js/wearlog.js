// Draws the wearlog chart from the built-in snapshot, then again with current numbers
// from the public export. If the request fails, the snapshot and its "As of" date stay.
(async () => {
  const chart = document.querySelector('.wearlog-chart[data-wearlog-id]')
  if (!chart) return

  const minus = (x) => String(x).replace('-', '−')
  const toF = (c) => Math.round((c * 9) / 5 + 32)
  const ACTIVITIES = ['Standing still', 'Walking', 'Walking briskly', 'Running']

  const RATINGS = [
    [-3, 'Freezing', '#23456e'],
    [-2, 'Cold', '#4a7fae'],
    [-1, 'Cool', '#8db4cb'],
    [0, 'Just right', '#c9962e'],
    [1, 'Warm', '#c9552f'],
    [2, 'Hot', '#8f2219'],
    [3, 'Sweltering', '#4a0d11'],
  ]
  const PER_ROW = 3 // stitches across each temperature band
  const W = 20 // stitch width
  const H = 15 // row pitch; stitches are taller than this so rows interlock
  const LEG = 'M.7 1.6C.7-.6 2.6-.6 4 .8L8.6 5.6Q9.7 6.8 9.7 8.4V17.4Q9.7 19.6 8.1 18L2 11.8Q.7 10.4.7 8.8Z'
  const STITCH = `${LEG}M19.3 1.6C19.3-.6 17.4-.6 16 .8L11.4 5.6Q10.3 6.8 10.3 8.4V17.4Q10.3 19.6 11.9 18L18 11.8Q19.3 10.4 19.3 8.8Z`

  const svgEl = (name, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
    return node
  }
  const el = (name, text, className) => {
    const node = document.createElement(name)
    if (text != null) node.textContent = text
    if (className) node.className = className
    return node
  }
  const wears = (n) => `${n} wear${n === 1 ? '' : 's'}`

  // One stitch per wear: a block per temperature band, filled from the bottom, coldest first.
  const drawKnit = (buckets) => {
    const knit = chart.querySelector('.knit')
    const rows = chart.querySelector('tbody[data-group="temperature"]')
    const ready = buckets.length > 0 && buckets.every((b) => b.ratings)
    knit.hidden = !ready
    rows.hidden = ready
    if (!ready) return

    // Keep the temperature axis continuous where a band has too few wears to publish.
    const step = buckets[0].to - buckets[0].from
    const bands = []
    for (let from = buckets[0].from; from <= buckets.at(-1).from; from += step) {
      bands.push(buckets.find((b) => b.from === from) ?? { from, to: from + step, n: 0, ratings: {} })
    }

    const pitch = PER_ROW + 1 // a plain stitch between bands
    const cols = bands.length * pitch
    const height = Math.ceil(Math.max(...bands.map((b) => b.n)) / PER_ROW) + 2
    const range = (b) => `${minus(toF(b.from))}–${minus(toF(b.to))}`

    const filled = new Map()
    bands.forEach((b, i) => {
      const stitches = RATINGS.flatMap(([v, name, color]) => Array(b.ratings[v] ?? 0).fill({ name, color }))
      stitches.forEach((st, k) => {
        const col = i * pitch + 1 + (k % PER_ROW)
        const row = height - 2 - Math.floor(k / PER_ROW)
        filled.set(`${col},${row}`, { ...st, title: `${range(b)} °F · ${st.name}` })
      })
    })

    const svg = chart.querySelector('.knit-fabric')
    // Half a stitch is cropped on each side, which centers the bands.
    svg.setAttribute('viewBox', `${W / 2} 3 ${cols * W} ${height * H}`)
    svg.setAttribute('aria-label', bands.filter((b) => b.n).map((b) => {
      const parts = RATINGS.filter(([v]) => b.ratings[v]).map(([v, name]) => `${b.ratings[v]} ${name.toLowerCase()}`)
      return `${range(b)} °F: ${wears(b.n)}, ${parts.join(', ')}`
    }).join('. '))
    const nodes = []
    for (let row = -1; row <= height; row++) {
      for (let col = 0; col <= cols; col++) {
        const st = filled.get(`${col},${row}`)
        const path = svgEl('path', { d: STITCH, transform: `translate(${col * W} ${row * H})` })
        if (st) {
          path.style.fill = st.color
          const title = svgEl('title', {})
          title.textContent = st.title
          path.append(title)
        }
        nodes.push(path)
      }
    }
    svg.replaceChildren(...nodes)

    chart.querySelector('.knit-axis').replaceChildren(...bands.map((b) => {
      const li = el('li', `${range(b)} °F`)
      li.append(el('span', b.n ? wears(b.n) : 'Too few'))
      return li
    }))
    chart.querySelector('.knit-legend').replaceChildren(
      ...RATINGS.filter(([v]) => bands.some((b) => b.ratings[v])).map(([, name, color]) => {
        const li = el('li')
        const icon = svgEl('svg', { viewBox: '0 0 20 19', 'aria-hidden': 'true' })
        const path = svgEl('path', { d: STITCH })
        path.style.fill = color
        icon.append(path)
        li.append(icon, name)
        return li
      }),
    )
  }

  const snapshot = document.getElementById('wearlog-snapshot')
  if (snapshot) drawKnit(JSON.parse(snapshot.textContent).by_bucket ?? [])

  let s
  try {
    const res = await fetch(chart.dataset.wearlogUrl, { signal: AbortSignal.timeout(10000) })
    if (!res.ok) return
    s = (await res.json()).stats?.[chart.dataset.wearlogId]
  } catch {
    return
  }
  if (!s?.by_bucket?.length) return

  const template = chart.querySelector('tbody tr:not(.group)')
  const makeRow = ({ label, value, n }) => {
    const row = template.cloneNode(true)
    const v = Math.max(-2, Math.min(2, value))
    const pos = `${(v + 2) * 25}%`
    row.querySelector('th').textContent = label
    const stem = row.querySelector('.stem')
    stem.style.left = `${(Math.min(v, 0) + 2) * 25}%`
    stem.style.width = `${Math.abs(v) * 25}%`
    row.querySelector('.dot').style.left = pos
    const shown = row.querySelector('.value')
    shown.style.left = pos
    shown.classList.toggle('warm', value > 0)
    shown.textContent = (value > 0 ? '+' : '') + minus(Math.round(value * 10) / 10)
    row.querySelector('.wears').textContent = n ?? ''
    return row
  }

  const wind = s.wind
  const hasWind = wind?.low_avg != null && wind?.high_avg != null
  const mph = hasWind ? Math.round(wind.threshold_kph / 1.609344) : null
  const groups = {
    temperature: s.by_bucket.map((b) => ({
      label: `${minus(toF(b.from))}–${minus(toF(b.to))} °F`, value: b.avg_thermal, n: b.n,
    })),
    activity: (s.by_activity ?? []).map((a) => ({
      label: ACTIVITIES[a.activity], value: a.avg_thermal, n: a.n,
    })),
    wind: hasWind
      ? [{ label: `Under ${mph} mph`, value: wind.low_avg }, { label: `${mph} mph and up`, value: wind.high_avg }]
      : [],
  }
  for (const [name, rows] of Object.entries(groups)) {
    const body = chart.querySelector(`tbody[data-group="${name}"]`)
    body.replaceChildren(body.querySelector('.group'), ...rows.map(makeRow))
    body.hidden = rows.length === 0
  }
  drawKnit(s.by_bucket)
  chart.querySelector('.wear-count').textContent = s.wear_count

  const banner = document.querySelector('.wearlog-banner')
  if (banner && s.comfort_range) {
    const { min, max } = s.comfort_range
    banner.querySelector('.range').textContent = `${minus(toF(min))}–${minus(toF(max))} °F`
    banner.querySelector('.detail').textContent =
      `${minus(min)}–${minus(max)} °C · from ${s.wear_count} logged wear${s.wear_count === 1 ? '' : 's'}`
  }

  const status = chart.querySelector('.wearlog-status')
  status.classList.add('live')
  status.textContent = 'Live · updates as I log wears'
})()
