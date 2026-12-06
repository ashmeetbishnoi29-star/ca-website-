import { createClient } from 'npm:@supabase/supabase-js@2.95.0'

const allowedOrigins = new Set([
  'http://127.0.0.1:8765',
  'http://localhost:8765',
])

function responseJson(body: unknown, status: number, origin: string | null) {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (origin && allowedOrigins.has(origin)) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Vary', 'Origin')
  }
  return new Response(JSON.stringify(body), { status, headers })
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin')
  const corsHeaders = new Headers({
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'apikey, content-type',
    'Vary': 'Origin',
  })
  if (origin && allowedOrigins.has(origin)) corsHeaders.set('Access-Control-Allow-Origin', origin)
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return responseJson({ error: 'Method not allowed.' }, 405, origin)
  if (origin && !allowedOrigins.has(origin)) return responseJson({ error: 'Origin not allowed.' }, 403, origin)
  try {
    const publishableKeys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')
      ? JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')!) as Record<string, string>
      : { default: Deno.env.get('SUPABASE_ANON_KEY') || '' }
    const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS')
      ? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!) as Record<string, string>
      : { default: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '' }
    const incomingKey = request.headers.get('apikey') || ''
    if (!incomingKey || !Object.values(publishableKeys).includes(incomingKey)) {
      return responseJson({ error: 'Unauthorized.' }, 401, origin)
    }
    const serviceKey = secretKeys.default
    const projectUrl = Deno.env.get('SUPABASE_URL')
    if (!serviceKey || !projectUrl) return responseJson({ error: 'Booking service is unavailable.' }, 503, origin)

    const rawBody = await request.text()
    if (rawBody.length > 16_000) return responseJson({ error: 'Request is too large.' }, 413, origin)
    const payload = JSON.parse(rawBody)
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return responseJson({ error: 'Invalid request.' }, 400, origin)
    }
    const name = typeof payload.name === 'string' ? payload.name.trim() : ''
    const contact = typeof payload.contact === 'string' ? payload.contact.trim() : ''
    const service = payload.service
    const note = typeof payload.note === 'string' ? payload.note.trim() : ''
    const preferredDate = payload.preferred_date || null
    const services = ['Everyday tailoring', 'Suit or formalwear', 'Occasion wear', 'Fabric consultation']
    if (typeof payload.website === 'string' && payload.website.trim()) {
      return responseJson({ ok: true }, 200, origin)
    }
    if (!name || name.length > 100 || !contact || contact.length > 160 ||
        !services.includes(service) || note.length > 1200) {
      return responseJson({ error: 'Please check the required fields and try again.' }, 400, origin)
    }
    if (preferredDate !== null && (typeof preferredDate !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
        Number.isNaN(Date.parse(`${preferredDate}T00:00:00Z`)) ||
        new Date(`${preferredDate}T00:00:00Z`).toISOString().slice(0, 10) !== preferredDate)) {
      return responseJson({ error: 'Please choose a valid visit date.' }, 400, origin)
    }

    const supabase = createClient(projectUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { error } = await supabase.from('booking_requests').insert({
      name,
      contact,
      service,
      preferred_date: preferredDate,
      note,
    })
    if (error) {
      console.error('Booking request insert failed:', error.message)
      return responseJson({ error: 'We could not save your request. Please try again.' }, 500, origin)
    }
    return responseJson({ ok: true }, 201, origin)
  } catch (error) {
    console.error('Booking request failed:', error)
    return responseJson({ error: 'We could not save your request. Please try again.' }, 400, origin)
  }
})
