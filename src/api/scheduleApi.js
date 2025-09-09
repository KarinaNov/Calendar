const BASE = import.meta.env?.VITE_API_BASE || 'https://68b863d2b715405043281830.mockapi.io'
const COL = `${BASE}/schedules`

const empty = () => ({ mo:[], tu:[], we:[], th:[], fr:[], sa:[], su:[] })
const pickDays = (obj) => {
  const out = empty()
  for (const k of Object.keys(out)) out[k] = Array.isArray(obj[k]) ? obj[k] : []
  return out
}

export async function loadSchedule() {
  const r = await fetch(COL)
  if (!r.ok) throw new Error('Load failed')
  const arr = await r.json()
  if (!Array.isArray(arr) || arr.length === 0) return { id:null, data:empty() }
  const { id, ...rest } = arr[0]
  return { id, data: pickDays(rest) }
}

export async function saveSchedule(id, data) {
  const url = id ? `${COL}/${id}` : COL
  const method = id ? 'PUT' : 'POST'
  const r = await fetch(url, { method, headers:{'content-type':'application/json'}, body: JSON.stringify(data) })
  if (!r.ok) throw new Error('Save failed')
  const json = await r.json()
  return { id: json.id ?? id, data: pickDays(json) }
}