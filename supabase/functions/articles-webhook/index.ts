import { createClient } from 'npm:@supabase/supabase-js@2'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

// Constant-time comparison so the key cannot be guessed from response timing.
function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const x = enc.encode(a)
  const y = enc.encode(b)
  if (x.length !== y.length) return false
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

type Item = Record<string, unknown>

// Only these columns exist on public.articles; every other payload field is ignored.
function toRow(a: Item) {
  const row: Record<string, unknown> = {
    external_id: String(a.id),
    title: a.title ?? null,
    slug: a.slug ?? null,
    content_html: a.content_html ?? null,
    content_markdown: a.content_markdown ?? null,
    meta_title: a.meta_title ?? null,
    meta_description: a.meta_description ?? null,
    subtitle: a.subtitle ?? null,
    category: a.category ?? null,
    author_name: a.author_name ?? null,
    image_url: a.image_url ?? null,
    read_time: a.read_time != null ? String(a.read_time) : null,
    word_count: typeof a.word_count === 'number' ? Math.round(a.word_count) : null,
    tags: a.tags ?? null,
    faqs: a.faqs ?? null,
    json_ld_schema: a.json_ld_schema ?? null,
    language_code: a.language_code ?? null,
    published_at: a.publish_date ?? null,
    updated_at: a.updated_at ?? new Date().toISOString(),
  }
  return row
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('GRANDRANKER_SECRET')
  const provided = req.headers.get('X-API-Key') ?? ''
  if (!secret || !safeEqual(provided, secret)) {
    return json({ error: 'Unauthorized' }, 401)
  }

  if (req.method === 'GET') return json({ ok: true })
  if (req.method === 'HEAD') return new Response(null, { status: 200 })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let payload: { event_type?: unknown; data?: Record<string, unknown> }
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  const eventType = payload?.event_type
  const data = payload?.data ?? {}

  if (eventType === 'publish_articles') {
    const articles = Array.isArray(data.articles) ? (data.articles as Item[]) : []
    const rows = articles
      .filter((a) => a && typeof a === 'object' && a.id != null && a.id !== '')
      .map(toRow)
    if (rows.length === 0) return json({ ok: true, upserted: 0 })

    const { error } = await supabase
      .from('articles')
      .upsert(rows, { onConflict: 'external_id' })
    if (error) {
      console.error('articles upsert failed', error)
      return json({ error: 'Could not save articles' }, 500)
    }
    return json({ ok: true, upserted: rows.length })
  }

  if (eventType === 'unpublish_article') {
    const id = data.id
    if (id == null || id === '') return json({ error: 'data.id is required' }, 400)
    const { error } = await supabase.from('articles').delete().eq('external_id', String(id))
    if (error) {
      console.error('articles delete failed', error)
      return json({ error: 'Could not delete article' }, 500)
    }
    return json({ ok: true, deleted: String(id) })
  }

  // Unknown events are acknowledged so the sender does not retry them.
  return json({ ok: true, ignored: true })
})
