import 'dotenv/config'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const { Pool } = pg

const PORT = Number(process.env.PORT || 4100)
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://recorder:recorder@localhost:5432/recorder'
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distDir = path.resolve(__dirname, '../dist')

const pool = new Pool({
  connectionString: DATABASE_URL,
})

const mealItemPalette = ['#2f9e44', '#f59f00', '#e03131', '#1971c2', '#9c36b5', '#0f766e', '#c2410c', '#be185d']
const defaultMealIcon = 'utensils'

async function ensureSchema() {
  await pool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto')

  await pool.query(`
    CREATE TABLE IF NOT EXISTS meal_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      normalized_title text NOT NULL UNIQUE,
      title text NOT NULL,
      color text NOT NULL,
      icon text NOT NULL,
      usage_count integer NOT NULL DEFAULT 0,
      created_at bigint NOT NULL,
      updated_at bigint NOT NULL
    )
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      kind text NOT NULL CHECK (kind IN ('meal', 'activity')),
      title text,
      meal_item_id uuid REFERENCES meal_items(id) ON DELETE SET NULL,
      date text NOT NULL,
      period text NOT NULL,
      color text,
      icon text,
      note text,
      created_at bigint NOT NULL
    )
  `)

  await pool.query('ALTER TABLE entries ADD COLUMN IF NOT EXISTS title text')
  await pool.query('ALTER TABLE entries ADD COLUMN IF NOT EXISTS meal_item_id uuid REFERENCES meal_items(id) ON DELETE SET NULL')
  await pool.query('ALTER TABLE entries ADD COLUMN IF NOT EXISTS icon text')
  await pool.query('ALTER TABLE entries ALTER COLUMN color DROP NOT NULL')
  await pool.query('ALTER TABLE entries ALTER COLUMN title DROP NOT NULL')

  await pool.query('CREATE INDEX IF NOT EXISTS entries_by_date ON entries (date, created_at DESC)')
  await pool.query('CREATE INDEX IF NOT EXISTS entries_by_meal_item_id ON entries (meal_item_id)')
  await pool.query('CREATE INDEX IF NOT EXISTS meal_items_by_usage_count ON meal_items (usage_count DESC, title ASC)')

  await backfillLegacyMealItems()
}

async function backfillLegacyMealItems() {
  const legacyMeals = await pool.query(`
    SELECT DISTINCT ON (LOWER(BTRIM(title)))
      id::text,
      title,
      color,
      created_at
    FROM entries
    WHERE kind = 'meal'
      AND meal_item_id IS NULL
      AND title IS NOT NULL
      AND BTRIM(title) <> ''
    ORDER BY LOWER(BTRIM(title)), created_at DESC
  `)

  for (const row of legacyMeals.rows) {
    const title = String(row.title).trim()
    const normalizedTitle = normalizeTitle(title)
    const now = Date.now()
    const inserted = await pool.query(
      `
        INSERT INTO meal_items (normalized_title, title, color, icon, usage_count, created_at, updated_at)
        VALUES ($1, $2, $3, $4, 0, $5, $5)
        ON CONFLICT (normalized_title)
        DO UPDATE SET
          title = EXCLUDED.title,
          color = COALESCE(meal_items.color, EXCLUDED.color),
          updated_at = EXCLUDED.updated_at
        RETURNING id::text
      `,
      [normalizedTitle, title, row.color || fallbackMealColor(title), defaultMealIcon, now],
    )

    await pool.query(
      `
        UPDATE entries
        SET meal_item_id = $1::uuid
        WHERE kind = 'meal'
          AND meal_item_id IS NULL
          AND LOWER(BTRIM(title)) = $2
      `,
      [inserted.rows[0].id, normalizedTitle],
    )
  }

  await pool.query(`
    UPDATE meal_items AS meal_items
    SET usage_count = counts.count
    FROM (
      SELECT meal_item_id, COUNT(*)::integer AS count
      FROM entries
      WHERE kind = 'meal' AND meal_item_id IS NOT NULL
      GROUP BY meal_item_id
    ) AS counts
    WHERE meal_items.id = counts.meal_item_id
  `)
}

function normalizeTitle(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

function trimString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function fallbackMealColor(title) {
  const seed = [...normalizeTitle(title)].reduce((total, character) => total + character.charCodeAt(0), 0)
  return mealItemPalette[seed % mealItemPalette.length]
}

function mapMealItem(row) {
  return {
    id: row.id,
    title: row.title,
    normalizedTitle: row.normalized_title,
    color: row.color,
    icon: row.icon,
    usageCount: Number(row.usage_count),
  }
}

function mapEntry(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.kind === 'meal' ? row.meal_title : row.title,
    date: row.date,
    period: row.period,
    color: row.kind === 'meal' ? row.meal_color : row.color,
    icon: row.kind === 'meal' ? row.meal_icon : row.icon,
    note: row.note || undefined,
    createdAt: Number(row.created_at),
    mealItemId: row.meal_item_id || undefined,
  }
}

async function listEntries() {
  const result = await pool.query(`
    SELECT
      entries.id::text,
      entries.kind,
      entries.title,
      entries.meal_item_id::text,
      entries.date,
      entries.period,
      entries.color,
      entries.icon,
      entries.note,
      entries.created_at,
      meal_items.title AS meal_title,
      meal_items.color AS meal_color,
      meal_items.icon AS meal_icon
    FROM entries
    LEFT JOIN meal_items ON meal_items.id = entries.meal_item_id
    ORDER BY entries.created_at DESC
  `)

  return result.rows.map(mapEntry)
}

async function listMealItems() {
  const result = await pool.query(`
    SELECT id::text, normalized_title, title, color, icon, usage_count
    FROM meal_items
    ORDER BY usage_count DESC, title ASC
  `)

  return result.rows.map(mapMealItem)
}

async function upsertMealItem({ title, color, icon }) {
  const normalizedTitle = normalizeTitle(title)
  const now = Date.now()
  const result = await pool.query(
    `
      INSERT INTO meal_items (normalized_title, title, color, icon, usage_count, created_at, updated_at)
      VALUES ($1, $2, $3, $4, 0, $5, $5)
      ON CONFLICT (normalized_title)
      DO UPDATE SET
        title = EXCLUDED.title,
        color = EXCLUDED.color,
        icon = EXCLUDED.icon,
        updated_at = EXCLUDED.updated_at
      RETURNING id::text, normalized_title, title, color, icon, usage_count
    `,
    [normalizedTitle, title, color || fallbackMealColor(title), icon || defaultMealIcon, now],
  )

  return mapMealItem(result.rows[0])
}

async function refreshMealItemUsage(mealItemId) {
  await pool.query(
    `
      UPDATE meal_items
      SET usage_count = (
        SELECT COUNT(*)::integer
        FROM entries
        WHERE kind = 'meal' AND meal_item_id = $1::uuid
      ),
      updated_at = $2
      WHERE id = $1::uuid
    `,
    [mealItemId, Date.now()],
  )
}

const app = express()
app.use(express.json())

app.get('/api/health', async (_request, response) => {
  try {
    await pool.query('SELECT 1')
    response.json({ ok: true })
  } catch (error) {
    console.error('Health check failed', error)
    response.status(500).json({ ok: false })
  }
})

app.get('/api/bootstrap', async (_request, response) => {
  try {
    const [entries, mealItems] = await Promise.all([listEntries(), listMealItems()])
    response.json({ entries, mealItems })
  } catch (error) {
    console.error('Failed to load bootstrap data', error)
    response.status(500).json({ error: 'Failed to load data' })
  }
})

app.get('/api/entries', async (_request, response) => {
  try {
    response.json(await listEntries())
  } catch (error) {
    console.error('Failed to list entries', error)
    response.status(500).json({ error: 'Failed to load entries' })
  }
})

app.get('/api/meal-items', async (_request, response) => {
  try {
    response.json(await listMealItems())
  } catch (error) {
    console.error('Failed to list meal items', error)
    response.status(500).json({ error: 'Failed to load meal items' })
  }
})

app.post('/api/entries', async (request, response) => {
  const kind = request.body?.kind === 'activity' ? 'activity' : request.body?.kind === 'meal' ? 'meal' : null
  const title = trimString(request.body?.title)
  const date = trimString(request.body?.date)
  const period = trimString(request.body?.period)
  const color = trimString(request.body?.color) || null
  const icon = trimString(request.body?.icon) || null
  const note = trimString(request.body?.note) || null

  if (!kind || !title || !date || !period) {
    response.status(400).json({ error: 'Missing required fields' })
    return
  }

  try {
    const createdAt = Date.now()

    if (kind === 'meal') {
      const mealItem = await upsertMealItem({
        title,
        color: color || fallbackMealColor(title),
        icon: icon || defaultMealIcon,
      })

      const result = await pool.query(
        `
          INSERT INTO entries (kind, title, meal_item_id, date, period, color, icon, note, created_at)
          VALUES ('meal', NULL, $1::uuid, $2, $3, NULL, NULL, NULL, $4)
          RETURNING id::text
        `,
        [mealItem.id, date, period, createdAt],
      )

      await refreshMealItemUsage(mealItem.id)

      const [entries, mealItems] = await Promise.all([listEntries(), listMealItems()])
      const createdEntry = entries.find((entry) => entry.id === result.rows[0].id)
      response.status(201).json({ entry: createdEntry, mealItems })
      return
    }

    const result = await pool.query(
      `
        INSERT INTO entries (kind, title, meal_item_id, date, period, color, icon, note, created_at)
        VALUES ('activity', $1, NULL, $2, $3, $4, $5, $6, $7)
        RETURNING id::text, kind, title, date, period, color, icon, note, created_at, NULL::text AS meal_item_id, NULL::text AS meal_title, NULL::text AS meal_color, NULL::text AS meal_icon
      `,
      [title, date, period, color || '#0f766e', icon, note, createdAt],
    )

    response.status(201).json({ entry: mapEntry(result.rows[0]) })
  } catch (error) {
    console.error('Failed to create entry', error)
    response.status(500).json({ error: 'Failed to save entry' })
  }
})

app.delete('/api/entries/:id', async (request, response) => {
  try {
    const deleted = await pool.query(
      `
        DELETE FROM entries
        WHERE id = $1
        RETURNING id::text, kind, meal_item_id::text
      `,
      [request.params.id],
    )

    if (deleted.rowCount === 0) {
      response.status(404).json({ error: 'Entry not found' })
      return
    }

    const deletedEntry = deleted.rows[0]
    let mealItems

    if (deletedEntry.kind === 'meal' && deletedEntry.meal_item_id) {
      await refreshMealItemUsage(deletedEntry.meal_item_id)
      mealItems = await listMealItems()
    }

    response.status(200).json({ ok: true, mealItems })
  } catch (error) {
    console.error('Failed to delete entry', error)
    response.status(500).json({ error: 'Failed to delete entry' })
  }
})

app.use(express.static(distDir))

app.get('/{*path}', (_request, response) => {
  response.sendFile(path.join(distDir, 'index.html'))
})

async function start() {
  await ensureSchema()
  app.listen(PORT, () => {
    console.log(`Recorder server listening on ${PORT}`)
  })
}

start().catch((error) => {
  console.error('Failed to start recorder server', error)
  process.exit(1)
})
