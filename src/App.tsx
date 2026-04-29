import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Coffee,
  Dumbbell,
  Home,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react'
import { ConvexProvider, ConvexReactClient, useMutation, useQuery } from 'convex/react'
import { makeFunctionReference } from 'convex/server'
import { format, isSameDay, startOfDay } from 'date-fns'
import './App.css'

const mealSlots = [
  'Pre-breakfast',
  'Breakfast',
  'Brunch',
  'Lunch',
  'Mid-day',
  'Dinner',
  'Post-Dinner',
] as const

const dayParts = [
  'Early morning',
  'Morning',
  'Noon',
  'Afternoon',
  'Evening',
  'Night',
  'Late night',
] as const

const activitySuggestions = [
  'Went to the gym',
  'Powercut',
  'Headache',
  'Walked outside',
  'Worked late',
  'Travel',
  'Good sleep',
  'Stressful day',
]

const themeNames = ['Mint Ledger', 'Ink Sunrise', 'Plum Focus', 'Paper Trail', 'Night Market']

type MealSlot = (typeof mealSlots)[number]
type DayPart = (typeof dayParts)[number]
type Screen = 'meals' | 'things' | 'calendar' | 'report'
type EntryKind = 'meal' | 'activity'

type Entry = {
  id: string
  kind: EntryKind
  title: string
  date: string
  period: MealSlot | DayPart | string
  color: string
  note?: string
  createdAt: number
}

type NewEntry = Omit<Entry, 'id' | 'createdAt'>

const api = {
  entries: {
    list: makeFunctionReference<'query', Record<string, never>, Entry[]>('entries:list'),
    add: makeFunctionReference<'mutation', NewEntry, string>('entries:add'),
    remove: makeFunctionReference<'mutation', { id: string }, null>('entries:remove'),
  },
}

const todayKey = () => format(new Date(), 'yyyy-MM-dd')
const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined
const convexClient = convexUrl ? new ConvexReactClient(convexUrl) : null

function App() {
  const initialTheme = getThemeFromUrl()

  return convexClient ? (
    <ConvexProvider client={convexClient}>
      <ConvexRecorder initialTheme={initialTheme} />
    </ConvexProvider>
  ) : (
    <LocalRecorder initialTheme={initialTheme} />
  )
}

function LocalRecorder({ initialTheme }: { initialTheme: number }) {
  const store = useLocalStore()

  return <RecorderApp initialTheme={initialTheme} mode="local" store={store} />
}

function ConvexRecorder({ initialTheme }: { initialTheme: number }) {
  const store = useConvexStore()

  return <RecorderApp initialTheme={initialTheme} mode="convex" store={store} />
}

type Store = ReturnType<typeof useLocalStore>

function RecorderApp({ initialTheme, mode, store }: { initialTheme: number; mode: 'convex' | 'local'; store: Store }) {
  const [screen, setScreen] = useState<Screen>('meals')
  const [theme, setTheme] = useState(initialTheme)
  const [selectedDate, setSelectedDate] = useState(todayKey())

  useEffect(() => {
    document.documentElement.dataset.theme = String(theme)
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('theme', String(theme))
    window.history.replaceState({}, '', nextUrl)
  }, [theme])

  const entries = store.entries
  const selectedEntries = entries.filter((entry) => entry.date === selectedDate)
  const todaysMeals = entries.filter((entry) => entry.kind === 'meal' && entry.date === todayKey())
  const todaysActivities = entries.filter((entry) => entry.kind === 'activity' && entry.date === todayKey())

  const nav = [
    { id: 'meals' as const, label: 'Meals', icon: Utensils },
    { id: 'things' as const, label: 'Things', icon: Activity },
    { id: 'calendar' as const, label: 'Calendar', icon: CalendarDays },
    { id: 'report' as const, label: 'Report', icon: BarChart3 },
  ]

  return (
    <main className="app-shell">
      <aside className="desktop-rail" aria-label="Primary navigation">
        <div className="rail-brand"><Home size={20} /></div>
        {nav.map((item) => (
          <button
            key={item.id}
            className={screen === item.id ? 'rail-item active' : 'rail-item'}
            onClick={() => setScreen(item.id)}
            type="button"
            title={item.label}
          >
            <item.icon size={20} />
          </button>
        ))}
      </aside>

      <section className="workbench">
        <header className="topbar">
          <div>
            <p className="eyebrow">Personal recorder</p>
            <h1>{screenTitle(screen)}</h1>
          </div>
          <div className="sync-pill" title={mode === 'convex' ? 'Using Convex database' : 'Using local storage until Convex is configured'}>
            {store.loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {mode === 'convex' ? 'Convex' : 'Local'}
          </div>
        </header>

        <div className="content-grid">
          <section className="primary-pane">
            {screen === 'meals' && <MealsScreen addEntry={store.addEntry} entries={todaysMeals} />}
            {screen === 'things' && <ThingsScreen addEntry={store.addEntry} entries={todaysActivities} />}
            {screen === 'calendar' && (
              <CalendarScreen
                entries={entries}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
              />
            )}
            {screen === 'report' && <ReportScreen entries={entries} />}
          </section>

          <aside className="detail-pane">
            <DaySummary
              date={selectedDate}
              entries={screen === 'meals' ? todaysMeals : screen === 'things' ? todaysActivities : selectedEntries}
              removeEntry={store.removeEntry}
            />
          </aside>
        </div>
      </section>

      <nav className="bottom-tabs" aria-label="Primary navigation">
        {nav.map((item) => (
          <button
            key={item.id}
            className={screen === item.id ? 'tab active' : 'tab'}
            onClick={() => setScreen(item.id)}
            type="button"
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="theme-dock" aria-label="Theme selector">
        {themeNames.map((name, index) => (
          <button
            key={name}
            className={theme === index + 1 ? 'theme-dot active' : 'theme-dot'}
            onClick={() => setTheme(index + 1)}
            type="button"
            title={`${index + 1}: ${name}`}
          >
            {index + 1}
          </button>
        ))}
      </div>
    </main>
  )
}

function MealsScreen({ addEntry, entries }: { addEntry: (entry: NewEntry) => void; entries: Entry[] }) {
  const [date, setDate] = useState(todayKey())
  const [slot, setSlot] = useState<MealSlot>('Breakfast')
  const [title, setTitle] = useState('')
  const [color, setColor] = useState('#2f9e44')

  const usedSlots = new Set(entries.map((entry) => entry.period))

  function submit() {
    const trimmed = title.trim()
    if (!trimmed) return
    addEntry({ kind: 'meal', title: trimmed, date, period: slot, color })
    setTitle('')
  }

  return (
    <div className="screen-stack">
      <EntryFormShell icon={<Coffee size={22} />} title="Log a meal" accent={color}>
        <label>
          <span>Date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label>
          <span>Meal window</span>
          <select value={slot} onChange={(event) => setSlot(event.target.value as MealSlot)}>
            {mealSlots.map((mealSlot) => (
              <option key={mealSlot}>{mealSlot}</option>
            ))}
          </select>
        </label>
        <label className="wide-field">
          <span>What did you have?</span>
          <input
            autoFocus
            placeholder="Poha, coffee, curd rice..."
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && submit()}
          />
        </label>
        <ColorChoice value={color} onChange={setColor} />
        <button className="primary-action" onClick={submit} type="button">
          <Plus size={18} />
          Add meal
        </button>
      </EntryFormShell>

      <section className="slot-board">
        {mealSlots.map((mealSlot) => (
          <div key={mealSlot} className={usedSlots.has(mealSlot) ? 'slot filled' : 'slot'}>
            <span>{mealSlot}</span>
            <strong>{entries.filter((entry) => entry.period === mealSlot).length || ''}</strong>
          </div>
        ))}
      </section>
    </div>
  )
}

function ThingsScreen({ addEntry, entries }: { addEntry: (entry: NewEntry) => void; entries: Entry[] }) {
  const [date, setDate] = useState(todayKey())
  const [period, setPeriod] = useState<DayPart>('Morning')
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [color, setColor] = useState('#0f766e')

  function submit() {
    const trimmed = title.trim()
    if (!trimmed) return
    addEntry({ kind: 'activity', title: trimmed, date, period, note: note.trim(), color })
    setTitle('')
    setNote('')
  }

  return (
    <div className="screen-stack">
      <EntryFormShell icon={<Dumbbell size={22} />} title="Record a thing" accent={color}>
        <label>
          <span>Date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label>
          <span>Time of day</span>
          <select value={period} onChange={(event) => setPeriod(event.target.value as DayPart)}>
            {dayParts.map((part) => (
              <option key={part}>{part}</option>
            ))}
          </select>
        </label>
        <label className="wide-field">
          <span>Activity or event</span>
          <input
            list="activity-suggestions"
            placeholder="Gym, powercut, headache..."
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && submit()}
          />
          <datalist id="activity-suggestions">
            {activitySuggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </label>
        <label className="wide-field">
          <span>Description</span>
          <textarea
            placeholder="Optional note for this instance"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <ColorChoice value={color} onChange={setColor} />
        <button className="primary-action" onClick={submit} type="button">
          <Plus size={18} />
          Add thing
        </button>
      </EntryFormShell>

      <QuickChips items={activitySuggestions} onPick={setTitle} />
      <section className="mini-ledger">
        <h2>Today</h2>
        {entries.length === 0 ? <p>No extra things recorded yet.</p> : entries.slice(0, 5).map((entry) => <EntryRow key={entry.id} entry={entry} />)}
      </section>
    </div>
  )
}

function CalendarScreen({
  entries,
  selectedDate,
  setSelectedDate,
}: {
  entries: Entry[]
  selectedDate: string
  setSelectedDate: (date: string) => void
}) {
  const [cursor, setCursor] = useState(startOfDay(new Date()))
  const days = useMemo(() => buildCalendar(cursor), [cursor])
  const monthLabel = format(cursor, 'MMMM yyyy')

  return (
    <div className="screen-stack">
      <section className="calendar-panel">
        <div className="calendar-head">
          <button type="button" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} title="Previous month">
            <ChevronLeft size={18} />
          </button>
          <h2>{monthLabel}</h2>
          <button type="button" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} title="Next month">
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="calendar-grid weekdays">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
        </div>
        <div className="calendar-grid days">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd')
            const dayEntries = entries.filter((entry) => entry.date === key)
            return (
              <button
                key={key}
                className={[day.getMonth() !== cursor.getMonth() ? 'muted' : '', key === selectedDate ? 'selected' : '', isSameDay(day, new Date()) ? 'today' : ''].join(' ')}
                onClick={() => setSelectedDate(key)}
                type="button"
              >
                <span>{format(day, 'd')}</span>
                <div className="day-dots">
                  {dayEntries.slice(0, 3).map((entry) => <i key={entry.id} style={{ background: entry.color }} />)}
                </div>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function ReportScreen({ entries }: { entries: Entry[] }) {
  const lastSeven = [...Array(7)].map((_, index) => {
    const day = new Date()
    day.setDate(day.getDate() - (6 - index))
    const key = format(day, 'yyyy-MM-dd')
    return {
      key,
      label: format(day, 'EEE'),
      meals: entries.filter((entry) => entry.kind === 'meal' && entry.date === key).length,
      things: entries.filter((entry) => entry.kind === 'activity' && entry.date === key).length,
    }
  })
  const mostLoggedMeal = mealSlots
    .map((slot) => ({ slot, count: entries.filter((entry) => entry.period === slot).length }))
    .sort((a, b) => b.count - a.count)[0]
  const activeDays = new Set(entries.map((entry) => entry.date)).size
  const maxBar = Math.max(1, ...lastSeven.map((day) => day.meals + day.things))

  return (
    <div className="screen-stack">
      <section className="report-hero">
        <div>
          <p className="eyebrow">Last 7 days</p>
          <h2>{entries.length} total records</h2>
        </div>
        <div className="report-stat"><Clock3 size={18} /> {activeDays} active days</div>
      </section>
      <section className="bar-report">
        {lastSeven.map((day) => (
          <div key={day.key} className="bar-day">
            <div className="bar-stack" style={{ height: `${Math.max(12, ((day.meals + day.things) / maxBar) * 132)}px` }}>
              <span className="meal-bar" style={{ flex: day.meals || 0.15 }} />
              <span className="thing-bar" style={{ flex: day.things || 0.15 }} />
            </div>
            <span>{day.label}</span>
          </div>
        ))}
      </section>
      <section className="insight-grid">
        <article>
          <Utensils size={20} />
          <span>Most used meal slot</span>
          <strong>{mostLoggedMeal?.count ? mostLoggedMeal.slot : 'Not enough data'}</strong>
        </article>
        <article>
          <Activity size={20} />
          <span>Things recorded</span>
          <strong>{entries.filter((entry) => entry.kind === 'activity').length}</strong>
        </article>
      </section>
    </div>
  )
}

function EntryFormShell({ children, icon, title, accent }: { children: React.ReactNode; icon: React.ReactNode; title: string; accent: string }) {
  return (
    <section className="entry-form" style={{ '--accent-live': accent } as React.CSSProperties}>
      <div className="form-title">
        <span>{icon}</span>
        <h2>{title}</h2>
      </div>
      <div className="form-grid">{children}</div>
    </section>
  )
}

function ColorChoice({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const colors = ['#2f9e44', '#f59f00', '#e03131', '#1971c2', '#9c36b5', '#0f766e']
  return (
    <fieldset className="color-choice">
      <legend>Color</legend>
      {colors.map((color) => (
        <button
          key={color}
          className={value === color ? 'swatch active' : 'swatch'}
          onClick={() => onChange(color)}
          type="button"
          title={color}
          style={{ background: color }}
        />
      ))}
    </fieldset>
  )
}

function QuickChips({ items, onPick }: { items: string[]; onPick: (item: string) => void }) {
  return <div className="quick-chips">{items.map((item) => <button key={item} onClick={() => onPick(item)} type="button">{item}</button>)}</div>
}

function DaySummary({ date, entries, removeEntry }: { date: string; entries: Entry[]; removeEntry: (id: string) => void }) {
  const meals = entries.filter((entry) => entry.kind === 'meal')
  const things = entries.filter((entry) => entry.kind === 'activity')

  return (
    <section className="day-summary">
      <p className="eyebrow">Selected day</p>
      <h2>{format(new Date(`${date}T12:00:00`), 'EEE, MMM d')}</h2>
      <div className="summary-counts">
        <span><Utensils size={16} /> {meals.length}</span>
        <span><Activity size={16} /> {things.length}</span>
      </div>
      <div className="entry-list">
        {entries.length === 0 ? <p className="empty-state">Nothing recorded for this day.</p> : entries.map((entry) => <EntryRow key={entry.id} entry={entry} removeEntry={removeEntry} />)}
      </div>
    </section>
  )
}

function EntryRow({ entry, removeEntry }: { entry: Entry; removeEntry?: (id: string) => void }) {
  return (
    <article className="entry-row">
      <i style={{ background: entry.color }} />
      <div>
        <strong>{entry.title}</strong>
        <span>{entry.period}{entry.note ? ` · ${entry.note}` : ''}</span>
      </div>
      {removeEntry && <button type="button" onClick={() => removeEntry(entry.id)} title="Delete"><Trash2 size={16} /></button>}
    </article>
  )
}

function useLocalStore() {
  const [entries, setEntries] = useState<Entry[]>(() => {
    const stored = localStorage.getItem('recorder.entries')
    return stored ? JSON.parse(stored) as Entry[] : []
  })

  useEffect(() => {
    localStorage.setItem('recorder.entries', JSON.stringify(entries))
  }, [entries])

  return {
    entries,
    loading: false,
    addEntry(entry: NewEntry) {
      setEntries((current) => [{ ...entry, id: crypto.randomUUID(), createdAt: Date.now() }, ...current])
    },
    removeEntry(id: string) {
      setEntries((current) => current.filter((entry) => entry.id !== id))
    },
  }
}

function useConvexStore() {
  const entries = useQuery(api.entries.list, {})
  const add = useMutation(api.entries.add)
  const remove = useMutation(api.entries.remove)

  return {
    entries: entries ?? [],
    loading: entries === undefined,
    addEntry(entry: NewEntry) {
      void add(entry)
    },
    removeEntry(id: string) {
      void remove({ id })
    },
  }
}

function buildCalendar(cursor: Date) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const start = new Date(first)
  start.setDate(first.getDate() - first.getDay())
  return [...Array(42)].map((_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return day
  })
}

function screenTitle(screen: Screen) {
  return screen === 'meals' ? 'Track meals' : screen === 'things' ? 'Track other things' : screen === 'calendar' ? 'Calendar' : 'Report'
}

function getThemeFromUrl() {
  const theme = Number(new URLSearchParams(window.location.search).get('theme') ?? '1')
  return Math.min(5, Math.max(1, Number.isFinite(theme) ? theme : 1))
}

export default App
