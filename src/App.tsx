import { Icon } from '@iconify/react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { RgbColorPicker } from 'react-colorful'
import CreatableSelect from 'react-select/creatable'
import type { InputActionMeta, SingleValue } from 'react-select'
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
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react'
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
type MealIconDefinition = {
  label: string
  icon: string
  keywords: string[]
}

type RgbColor = {
  r: number
  g: number
  b: number
}

const mealColors = ['#2f9e44', '#74b816', '#f59f00', '#f76707', '#e03131', '#c2255c', '#9c36b5', '#5f3dc4', '#1971c2', '#0f766e', '#495057']

const mealIconCatalog = {
  restaurant: {
    label: 'Plate',
    icon: 'material-symbols:restaurant',
    keywords: ['meal', 'food', 'plate', 'dish', 'family meal'],
  },
  curryRice: {
    label: 'Curry rice',
    icon: 'twemoji:curry-rice',
    keywords: ['curry rice', 'kari', 'japanese curry', 'katsu curry'],
  },
  breakfastDining: {
    label: 'Breakfast',
    icon: 'material-symbols:breakfast-dining',
    keywords: ['breakfast', 'morning', 'poha', 'upma', 'idli', 'dosa', 'uttapam', 'pongal', 'appam', 'pesarattu'],
  },
  waffle: {
    label: 'Dosa / waffle',
    icon: 'twemoji:waffle',
    keywords: ['dosa', 'masala dosa', 'plain dosa', 'set dosa', 'neer dosa', 'waffle'],
  },
  bakeryDining: {
    label: 'Bread',
    icon: 'material-symbols:bakery-dining',
    keywords: ['bread', 'bakery', 'toast', 'croissant', 'paratha', 'naan', 'roti', 'chapati', 'kulcha', 'bun'],
  },
  flatbread: {
    label: 'Flatbread',
    icon: 'twemoji:stuffed-flatbread',
    keywords: ['paratha', 'naan', 'roti', 'chapati', 'kulcha', 'wrap', 'roll', 'kathi roll'],
  },
  lunchDining: {
    label: 'Lunch',
    icon: 'material-symbols:lunch-dining',
    keywords: ['lunch', 'afternoon', 'veg meal', 'sabzi', 'paneer', 'dal chawal'],
  },
  dinnerDining: {
    label: 'Dinner',
    icon: 'material-symbols:dinner-dining',
    keywords: ['dinner', 'night', 'supper', 'hearty meal', 'non veg'],
  },
  setMeal: {
    label: 'Set meal',
    icon: 'material-symbols:set-meal',
    keywords: ['thali', 'combo', 'set meal', 'meal box', 'south indian meal', 'full meal'],
  },
  bentoBox: {
    label: 'Meal box',
    icon: 'twemoji:bento-box',
    keywords: ['meal prep', 'lunch box', 'bento', 'combo meal', 'packed meal'],
  },
  riceBowl: {
    label: 'Rice bowl',
    icon: 'material-symbols:rice-bowl',
    keywords: ['rice', 'biryani', 'pulao', 'pulav', 'khichdi', 'kichdi', 'curd rice', 'lemon rice', 'tomato rice'],
  },
  cookedRice: {
    label: 'Cooked rice',
    icon: 'twemoji:cooked-rice',
    keywords: ['fried rice', 'jeera rice', 'plain rice', 'steamed rice', 'ghee rice'],
  },
  riceBall: {
    label: 'Rice snack',
    icon: 'twemoji:rice-ball',
    keywords: ['onigiri', 'rice snack', 'rice cake', 'rice bite'],
  },
  riceCracker: {
    label: 'Crisp snack',
    icon: 'twemoji:rice-cracker',
    keywords: ['cracker', 'khakhra', 'papad', 'murukku', 'snack'],
  },
  soupKitchen: {
    label: 'Curry',
    icon: 'material-symbols:soup-kitchen',
    keywords: ['curry', 'sambar', 'rasam', 'dal', 'gravy', 'soup', 'stew', 'korma'],
  },
  potOfFood: {
    label: 'Pot meal',
    icon: 'twemoji:pot-of-food',
    keywords: ['biryani', 'pulao', 'pot rice', 'one pot meal', 'khichdi', 'kichdi'],
  },
  shallowPan: {
    label: 'Pan meal',
    icon: 'twemoji:shallow-pan-of-food',
    keywords: ['fried rice', 'stir fry', 'paella', 'mixed rice', 'tawa pulao'],
  },
  ramenDining: {
    label: 'Bowl',
    icon: 'material-symbols:ramen-dining',
    keywords: ['noodles', 'ramen', 'maggi', 'sevai', 'vermicelli', 'bowl meal'],
  },
  steamingBowl: {
    label: 'Steaming bowl',
    icon: 'twemoji:steaming-bowl',
    keywords: ['noodle soup', 'pho', 'soup bowl', 'porridge', 'kanji'],
  },
  takeoutBox: {
    label: 'Takeout',
    icon: 'twemoji:takeout-box',
    keywords: ['chinese', 'indo chinese', 'schezwan', 'manchurian', 'hakka noodles', 'takeout'],
  },
  dumpling: {
    label: 'Dumpling',
    icon: 'twemoji:dumpling',
    keywords: ['momos', 'dumpling', 'dimsum', 'gyoza', 'wonton'],
  },
  localCafe: {
    label: 'Tea / coffee',
    icon: 'material-symbols:local-cafe',
    keywords: ['tea', 'chai', 'coffee', 'filter coffee', 'latte', 'beverage', 'drink'],
  },
  teacup: {
    label: 'Tea',
    icon: 'twemoji:teacup-without-handle',
    keywords: ['chai', 'tea', 'green tea', 'milk tea'],
  },
  hotBeverage: {
    label: 'Hot drink',
    icon: 'twemoji:hot-beverage',
    keywords: ['filter coffee', 'coffee', 'cappuccino', 'hot drink', 'hot chocolate'],
  },
  egg: {
    label: 'Egg',
    icon: 'material-symbols:egg',
    keywords: ['egg', 'omelette', 'omelet', 'anda', 'boiled egg'],
  },
  poultryLeg: {
    label: 'Chicken',
    icon: 'twemoji:poultry-leg',
    keywords: ['chicken', 'tandoori', '65', 'fried chicken', 'drumstick'],
  },
  cutOfMeat: {
    label: 'Meat',
    icon: 'twemoji:cut-of-meat',
    keywords: ['mutton', 'lamb', 'meat', 'steak', 'beef'],
  },
  fishMeal: {
    label: 'Fish',
    icon: 'twemoji:fish',
    keywords: ['fish', 'seafood', 'fish curry', 'fish fry', 'prawn'],
  },
  cookie: {
    label: 'Snack',
    icon: 'material-symbols:cookie',
    keywords: ['snack', 'cookie', 'biscuit', 'cracker', 'rusk'],
  },
  falafel: {
    label: 'Fritter',
    icon: 'twemoji:falafel',
    keywords: ['vada', 'medu vada', 'pakora', 'bhaji', 'fritter'],
  },
  salad: {
    label: 'Salad',
    icon: 'twemoji:green-salad',
    keywords: ['salad', 'kosambari', 'kachumber', 'veggie bowl'],
  },
  icecream: {
    label: 'Dessert',
    icon: 'material-symbols:icecream',
    keywords: ['dessert', 'ice cream', 'kulfi', 'sweet'],
  },
  shortcake: {
    label: 'Sweet',
    icon: 'twemoji:shortcake',
    keywords: ['cake', 'pastry', 'mithai', 'sweet', 'dessert'],
  },
  localPizza: {
    label: 'Pizza',
    icon: 'material-symbols:local-pizza',
    keywords: ['pizza', 'slice'],
  },
  sandwich: {
    label: 'Sandwich',
    icon: 'twemoji:sandwich',
    keywords: ['sandwich', 'toastie', 'grill sandwich', 'club sandwich'],
  },
} satisfies Record<string, MealIconDefinition>

const legacyMealIconAliases = {
  utensils: 'restaurant',
  pizza: 'localPizza',
  sandwich: 'setMeal',
  soup: 'soupKitchen',
  coffee: 'localCafe',
  soda: 'localCafe',
  croissant: 'bakeryDining',
  cookie: 'cookie',
  iceCream: 'icecream',
  fish: 'setMeal',
  beef: 'dinnerDining',
  apple: 'breakfastDining',
  chefHat: 'setMeal',
} satisfies Record<string, keyof typeof mealIconCatalog>

type MealIconKey = keyof typeof mealIconCatalog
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
  color?: string
  icon?: MealIconKey
  note?: string
  createdAt: number
  mealItemId?: string
}

type MealItem = {
  id: string
  title: string
  normalizedTitle: string
  color: string
  icon: MealIconKey
  usageCount: number
}

type DisplayEntry = Entry & {
  displayTitle: string
  displayColor: string
  displayIcon: MealIconKey
}

type ActivityDraft = {
  kind: 'activity'
  title: string
  date: string
  period: string
  color: string
  note?: string
}

type MealDraft = {
  kind: 'meal'
  title: string
  date: string
  period: string
  color: string
  icon: MealIconKey
}

type NewEntry = ActivityDraft | MealDraft

type BootstrapPayload = {
  entries: Entry[]
  mealItems: MealItem[]
}

type CreateEntryResponse = {
  entry: Entry
  mealItems?: MealItem[]
}

type DeleteEntryResponse = {
  ok: boolean
  mealItems?: MealItem[]
}

type MealOption = {
  value: string
  label: string
  item?: MealItem
}

const todayKey = () => format(new Date(), 'yyyy-MM-dd')

function normalizeTitle(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

function normalizeMealIconKey(key?: string): MealIconKey {
  if (key && key in mealIconCatalog) {
    return key as MealIconKey
  }

  if (key && key in legacyMealIconAliases) {
    return legacyMealIconAliases[key as keyof typeof legacyMealIconAliases]
  }

  return 'restaurant'
}

function scoreMealIcon(icon: MealIconDefinition, query: string) {
  const normalizedQuery = normalizeTitle(query)
  if (!normalizedQuery) return 0

  const searchTerms = [icon.label, ...icon.keywords].map(normalizeTitle)
  let score = 0

  for (const term of searchTerms) {
    if (term === normalizedQuery) {
      score += 120
      continue
    }

    if (term.startsWith(normalizedQuery) || normalizedQuery.startsWith(term)) {
      score += 70
      continue
    }

    if (term.includes(normalizedQuery) || normalizedQuery.includes(term)) {
      score += 48
    }
  }

  for (const token of normalizedQuery.split(' ').filter(Boolean)) {
    for (const term of searchTerms) {
      if (term === token) {
        score += 28
      } else if (term.split(' ').includes(token)) {
        score += 18
      } else if (term.includes(token)) {
        score += 8
      }
    }
  }

  return score
}

function chunkItems<T>(items: T[], size: number) {
  const pages: T[][] = []

  for (let index = 0; index < items.length; index += size) {
    pages.push(items.slice(index, index + size))
  }

  return pages
}

function clampChannel(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function hexToRgb(value: string): RgbColor | null {
  const normalized = value.trim().replace('#', '')
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(normalized)) {
    return null
  }

  const full = normalized.length === 3 ? normalized.split('').map((part) => `${part}${part}`).join('') : normalized

  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

function rgbToHex(color: RgbColor) {
  return `#${[color.r, color.g, color.b].map((channel) => clampChannel(channel).toString(16).padStart(2, '0')).join('')}`
}

function getMealIcon(key?: string) {
  const iconKey = normalizeMealIconKey(key)
  return mealIconCatalog[iconKey]
}

function MealGlyph({ iconKey, size }: { iconKey?: string; size: number }) {
  const icon = getMealIcon(iconKey)

  return <Icon icon={icon.icon} height={size} width={size} />
}

function resolveEntry(entry: Entry, mealItemMap: Map<string, MealItem>) {
  if (entry.kind === 'meal' && entry.mealItemId) {
    const mealItem = mealItemMap.get(entry.mealItemId)
    if (mealItem) {
      return {
        ...entry,
        displayTitle: mealItem.title,
        displayColor: mealItem.color,
        displayIcon: normalizeMealIconKey(mealItem.icon),
      } satisfies DisplayEntry
    }
  }

  return {
    ...entry,
    displayTitle: entry.title,
    displayColor: entry.color || '#0f766e',
    displayIcon: normalizeMealIconKey(entry.icon || (entry.kind === 'activity' ? 'setMeal' : 'restaurant')),
  } satisfies DisplayEntry
}

function App() {
  const initialTheme = getThemeFromUrl()
  const store = useApiStore()

  return <RecorderApp initialTheme={initialTheme} store={store} />
}

type Store = ReturnType<typeof useApiStore>

function RecorderApp({ initialTheme, store }: { initialTheme: number; store: Store }) {
  const [screen, setScreen] = useState<Screen>('meals')
  const [theme, setTheme] = useState(initialTheme)
  const [selectedDate, setSelectedDate] = useState(todayKey())

  useEffect(() => {
    document.documentElement.dataset.theme = String(theme)
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('theme', String(theme))
    window.history.replaceState({}, '', nextUrl)
  }, [theme])

  const mealItemMap = useMemo(() => new Map(store.mealItems.map((item) => [item.id, item])), [store.mealItems])
  const entries = useMemo(() => store.entries.map((entry) => resolveEntry(entry, mealItemMap)), [mealItemMap, store.entries])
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
        </header>

        {store.error && (
          <p className="inline-error" role="status">
            {store.error}
          </p>
        )}

        <div className="content-grid">
          <section className="primary-pane">
            {screen === 'meals' && (
              <MealsScreen
                addEntry={store.addEntry}
                entries={todaysMeals}
                mealItems={store.mealItems}
              />
            )}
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

function MealsScreen({
  addEntry,
  entries,
  mealItems,
}: {
  addEntry: (entry: NewEntry) => void
  entries: DisplayEntry[]
  mealItems: MealItem[]
}) {
  const [date, setDate] = useState(todayKey())
  const [slot, setSlot] = useState<MealSlot>('Breakfast')
  const [title, setTitle] = useState('')
  const [color, setColor] = useState(mealColors[0])
  const [icon, setIcon] = useState<MealIconKey>('restaurant')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [customColorOpen, setCustomColorOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement | null>(null)

  const mealOptions = useMemo<MealOption[]>(
    () => mealItems.map((item) => ({ value: item.id, label: item.title, item })),
    [mealItems],
  )
  const rankedMealIcons = useMemo(
    () => (Object.keys(mealIconCatalog) as MealIconKey[])
      .map((key, index) => ({
        key,
        item: mealIconCatalog[key],
        score: scoreMealIcon(mealIconCatalog[key], title),
        index,
      }))
      .sort((left, right) => right.score - left.score || left.index - right.index),
    [title],
  )
  const mealIconPages = useMemo(() => chunkItems(rankedMealIcons, 16), [rankedMealIcons])
  const activeRgbColor = useMemo(() => hexToRgb(color) ?? hexToRgb(mealColors[0])!, [color])
  const isPresetColor = mealColors.includes(color)

  const populatedSlots = mealSlots
    .map((mealSlot) => ({
      slot: mealSlot,
      count: entries.filter((entry) => entry.period === mealSlot).length,
    }))
    .filter((group) => group.count > 0)

  useEffect(() => {
    function handlePointer(event: MouseEvent) {
      if (!pickerRef.current?.contains(event.target as Node)) {
        setPickerOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointer)
    return () => document.removeEventListener('mousedown', handlePointer)
  }, [])

  function applyMealItemProfile(mealItem: MealItem) {
    setTitle(mealItem.title)
    setColor(mealItem.color)
    setIcon(normalizeMealIconKey(mealItem.icon))
    setCustomColorOpen(!mealColors.includes(mealItem.color))
  }

  function syncProfileFromTypedTitle(nextTitle: string) {
    const matchedItem = mealItems.find((item) => item.normalizedTitle === normalizeTitle(nextTitle))
    if (matchedItem) {
      applyMealItemProfile(matchedItem)
      return
    }

    setTitle(nextTitle)
  }

  function submit() {
    const trimmed = title.trim()
    if (!trimmed) return

    addEntry({
      kind: 'meal',
      title: trimmed,
      date,
      period: slot,
      color,
      icon,
    })
    setTitle('')
    setColor(mealColors[0])
    setIcon('restaurant')
    setCustomColorOpen(false)
    setPickerOpen(false)
  }

  const selectedOption = useMemo(() => {
    if (!title) return null

    const matched = mealItems.find((item) => item.normalizedTitle === normalizeTitle(title))
    if (matched) {
      return { value: matched.id, label: matched.title, item: matched }
    }

    return { value: title, label: title }
  }, [mealItems, title])

  function togglePickerOpen() {
    setPickerOpen((current) => {
      const next = !current
      if (next) {
        setCustomColorOpen(!mealColors.includes(color))
      }
      return next
    })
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
        <div className="wide-field meal-editor">
          <div className="meal-metadata" ref={pickerRef}>
            <span className="field-label">Look</span>
            <button
              className="meal-meta-trigger"
              onClick={togglePickerOpen}
              style={{ '--swatch-color': color } as CSSProperties}
              type="button"
            >
              <MealGlyph iconKey={icon} size={18} />
            </button>
            {pickerOpen && (
              <div className="meal-meta-popover">
                <div className="meal-meta-section">
                  <p>Icon</p>
                  <div className="icon-carousel" aria-label="Meal icons">
                    {mealIconPages.map((page, pageIndex) => (
                      <div className="icon-page" key={`icon-page-${pageIndex}`}>
                        {page.map(({ key, item }) => (
                          <button
                            key={key}
                            className={icon === key ? 'icon-choice active' : 'icon-choice'}
                            onClick={() => setIcon(key)}
                            aria-label={item.label}
                            aria-pressed={icon === key}
                            title={item.label}
                            type="button"
                          >
                            <Icon icon={item.icon} height={20} width={20} />
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                  {mealIconPages.length > 1 && <small className="icon-scroll-hint">Swipe sideways for more</small>}
                </div>
                <div className="meal-meta-section">
                  <p>Color</p>
                  <div className="meal-swatch-grid">
                    {mealColors.map((swatch) => (
                      <button
                        key={swatch}
                        className={color === swatch ? 'meal-swatch active' : 'meal-swatch'}
                        onClick={() => {
                          setColor(swatch)
                          setCustomColorOpen(false)
                        }}
                        style={{ background: swatch }}
                        type="button"
                      />
                    ))}
                    <button
                      className={customColorOpen || !isPresetColor ? 'meal-swatch meal-swatch-custom active' : 'meal-swatch meal-swatch-custom'}
                      onClick={() => setCustomColorOpen(true)}
                      style={{ '--swatch-color': color } as CSSProperties}
                      type="button"
                    >
                      RGB
                    </button>
                  </div>
                  {customColorOpen && (
                    <div className="custom-color-panel">
                      <div className="custom-color-header">
                        <span className="custom-color-preview" style={{ background: color }} />
                        <strong>{color.toUpperCase()}</strong>
                      </div>
                      <RgbColorPicker color={activeRgbColor} onChange={(nextColor) => setColor(rgbToHex(nextColor))} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <label className="meal-input-wrap">
            <span>What did you have?</span>
            <CreatableSelect
              classNamePrefix="meal-select"
              inputValue={title}
              isClearable
              menuPlacement="auto"
              onChange={(option: SingleValue<MealOption>) => {
                if (!option) {
                  setTitle('')
                  return
                }
                if (option.item) {
                  applyMealItemProfile(option.item)
                  return
                }
                setTitle(option.label)
              }}
              onCreateOption={(value) => {
                const trimmed = value.trim()
                if (!trimmed) return
                setTitle(trimmed)
              }}
              onInputChange={(value: string, meta: InputActionMeta) => {
                if (meta.action === 'input-change') {
                  syncProfileFromTypedTitle(value)
                }
              }}
              options={mealOptions}
              placeholder="Poha, pizza, coffee..."
              value={selectedOption}
              formatCreateLabel={(value) => `Use "${value}"`}
              noOptionsMessage={({ inputValue }) => (inputValue ? 'Press enter to use this' : 'Start typing to see past meals')}
            />
          </label>
        </div>
        <button className="primary-action" onClick={submit} type="button">
          <Plus size={18} />
          Add meal
        </button>
      </EntryFormShell>

      {populatedSlots.length > 0 && (
        <section className="slot-board slot-board-compact">
          {populatedSlots.map((group) => (
            <div key={group.slot} className="slot filled">
              <span>{group.slot}</span>
              <strong>{group.count}</strong>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

function ThingsScreen({ addEntry, entries }: { addEntry: (entry: NewEntry) => void; entries: DisplayEntry[] }) {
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
  entries: DisplayEntry[]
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
                  {dayEntries.slice(0, 3).map((entry) => <i key={entry.id} style={{ background: entry.displayColor }} />)}
                </div>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function ReportScreen({ entries }: { entries: DisplayEntry[] }) {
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

function EntryFormShell({ children, icon, title, accent }: { children: ReactNode; icon: ReactNode; title: string; accent: string }) {
  return (
    <section className="entry-form" style={{ '--accent-live': accent } as CSSProperties}>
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

function DaySummary({ date, entries, removeEntry }: { date: string; entries: DisplayEntry[]; removeEntry: (id: string) => void }) {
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

function EntryRow({ entry, removeEntry }: { entry: DisplayEntry; removeEntry?: (id: string) => void }) {
  return (
    <article className="entry-row">
      <div className="entry-chip" style={{ '--entry-color': entry.displayColor } as CSSProperties}>
        <MealGlyph iconKey={entry.displayIcon} size={16} />
      </div>
      <div>
        <strong>{entry.displayTitle}</strong>
        <span>{entry.period}{entry.note ? ` · ${entry.note}` : ''}</span>
      </div>
      {removeEntry && <button type="button" onClick={() => removeEntry(entry.id)} title="Delete"><Trash2 size={16} /></button>}
    </article>
  )
}

function useApiStore() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [mealItems, setMealItems] = useState<MealItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const response = await fetch('/api/bootstrap')
        if (!response.ok) {
          throw new Error(`Failed to load data (${response.status})`)
        }
        const payload = await response.json() as BootstrapPayload
        if (!cancelled) {
          setEntries(payload.entries)
          setMealItems(payload.mealItems)
          setError(null)
        }
      } catch (caughtError) {
        if (!cancelled) {
          const message = caughtError instanceof Error ? caughtError.message : 'Failed to reach the recorder server'
          setError(message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadData()

    return () => {
      cancelled = true
    }
  }, [])

  return {
    entries,
    mealItems,
    loading,
    error,
    addEntry(entry: NewEntry) {
      void (async () => {
        try {
          const response = await fetch('/api/entries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry),
          })

          if (!response.ok) {
            throw new Error(`Failed to save entry (${response.status})`)
          }

          const payload = await response.json() as CreateEntryResponse
          setEntries((current) => [payload.entry, ...current])
          if (payload.mealItems) {
            setMealItems(payload.mealItems)
          }
          setError(null)
        } catch (caughtError) {
          const message = caughtError instanceof Error ? caughtError.message : 'Failed to save entry'
          setError(message)
        }
      })()
    },
    removeEntry(id: string) {
      void (async () => {
        try {
          const response = await fetch(`/api/entries/${id}`, { method: 'DELETE' })

          if (!response.ok) {
            throw new Error(`Failed to delete entry (${response.status})`)
          }

          const payload = await response.json() as DeleteEntryResponse
          setEntries((current) => current.filter((entry) => entry.id !== id))
          if (payload.mealItems) {
            setMealItems(payload.mealItems)
          }
          setError(null)
        } catch (caughtError) {
          const message = caughtError instanceof Error ? caughtError.message : 'Failed to delete entry'
          setError(message)
        }
      })()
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
