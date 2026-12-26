import { useRef, useState, type ReactNode } from 'react'
import { formatMinutes, totalMinutes } from '../quantity.ts'
import { book } from '../recipes.ts'
import {
  DIETS, formatFilters, hasFilters, ingredientsOf, isInSeason, MAX_MINUTES, parseFilters, search, SECTION_PATHS, sectionOf, SECTIONS,
  type Diet, type Filters, type Result, type Section,
} from '../search.ts'
import { useClosedChapters, useFavorites } from '../storage.ts'
import { DIFFICULTIES, type Difficulty } from '../types.ts'

const today = new Date()
const pick = (labels: Record<string, string>, keep: (id: string) => boolean) =>
  Object.entries(labels).filter(([id]) => keep(id))
const sectionOfRecipe = (slug: string) => sectionOf(book.recipes[slug]?.type ?? '')

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value]

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="pill" aria-pressed={on} onClick={onClick}>{children}</button>
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="pills">{children}</div>
    </fieldset>
  )
}

type EntryProps = Result & { favorite: boolean; fridge: boolean; chapter: boolean }

/** Une ligne de sommaire. Sous un titre de chapitre, le type ne se répète pas. */
function Entry({ slug, missing, favorite, fridge, chapter }: EntryProps) {
  const recipe = book.recipes[slug]
  if (!recipe) return null
  const about = [!chapter && book.tags.types[recipe.type], book.tags.origins[recipe.origin ?? '']].filter(Boolean).join(' · ')
  const season = !fridge && isInSeason(book, slug, today)
  return (
    <li>
      <a className="entry" href={`/recettes/${slug}`}>
        <span className="line">
          <span className="name">
            {recipe.title}
            {favorite && <span className="heart" role="img" aria-label="Favori"> ♥</span>}
          </span>
          <span className="leader" aria-hidden="true" />
          <span className="time">{formatMinutes(totalMinutes(book, slug))}</span>
        </span>
        {(about || season || fridge) && (
          <span className="meta">
            {about}
            {season && <span className="mark">{about && ' · '}De saison</span>}
            {fridge && (
              <span className="mark">
                {about && ' · '}
                {missing.length === 0
                  ? 'Tu as tout'
                  : `Il manque : ${missing.slice(0, 3).map((id) => book.ingredients[id]?.plural ?? id).join(', ')}${missing.length > 3 ? ` et ${missing.length - 3} de plus` : ''}`}
              </span>
            )}
          </span>
        )}
      </a>
    </li>
  )
}

/** Le sommaire d'un onglet. Tous ont la même recherche et les mêmes filtres. */
export function Home({ section }: { section: Section }) {
  const main = section === '/'
  const all = Object.entries(book.recipes).filter(([slug]) => sectionOfRecipe(slug) === section)
  const used = new Set(all.flatMap(([slug]) => ingredientsOf(book, slug)))
  // Une catégorie sans recette ne mènerait nulle part.
  const types = pick(book.tags.types, (id) => all.some(([, recipe]) => recipe.type === id))
  const origins = pick(book.tags.origins, (id) => all.some(([, recipe]) => recipe.origin === id))
  const themes = pick(book.tags.themes, (id) => all.some(([, recipe]) => recipe.themes.includes(id)))
  const seasonal = all.some(([, recipe]) => recipe.seasons)

  const [filters, setFilters] = useState(() => parseFilters(book, new URLSearchParams(location.search)))
  const favorites = useFavorites()
  const drawer = useRef<HTMLDialogElement>(null)
  const [closed, saveClosed] = useClosedChapters()
  const found = search(book, filters, favorites.slugs, today)
  const results = found.filter(({ slug }) => sectionOfRecipe(slug) === section)
  const filtered = hasFilters(filters)
  const fridge = filters.fridge && filters.ingredients.length > 0
  const active = [
    ...filters.types, ...filters.origins, ...filters.themes, ...filters.difficulties, ...filters.ingredients,
    filters.diet, filters.maxMinutes, filters.inSeason, filters.favorites,
  ].filter(Boolean).length
  // Changer d'onglet garde le mot cherché.
  const query = filters.text.trim() ? `?${new URLSearchParams({ q: filters.text })}` : ''

  // Une recherche ou « ce que j'ai » classe par pertinence : les chapitres casseraient cet ordre.
  const ranked = !main || fridge || filters.text.trim() !== ''
  const entries = (list: Result[]) => (
    <ul className="entries">
      {list.map((result) => (
        <Entry key={result.slug} {...result} fridge={fridge} chapter={!ranked || !main} favorite={favorites.slugs.includes(result.slug)} />
      ))}
    </ul>
  )

  function change(patch: Partial<Filters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    const params = formatFilters(next)
    history.replaceState(null, '', params ? `${section}?${params}` : section)
  }

  const clear = () => change(parseFilters(book, new URLSearchParams()))

  return (
    <main>
      <h1 className="cover">Carnet de cuisine</h1>
      <nav className="tabs" aria-label="Onglets du carnet">
        {SECTION_PATHS.map((path) => (
          <a key={path} href={path + query} aria-current={path === section ? 'page' : undefined}>{SECTIONS[path].label}</a>
        ))}
      </nav>
      <div className="find">
        <input
          type="search"
          aria-label={`Chercher dans ${SECTIONS[section].label}`}
          placeholder={main ? 'Nom, ingrédient, catégorie' : 'Nom, ingrédient'}
          value={filters.text}
          onChange={(event) => change({ text: event.target.value })}
        />
        <button type="button" className="burger" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          <span aria-hidden="true">☰</span> Filtres{active > 0 && ` (${active})`}
        </button>
      </div>

      <dialog
        ref={drawer}
        className="drawer"
        aria-label="Filtres"
        // Le voile fait partie du dialogue : un clic à côté du volet ferme.
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className="panel">
          <div className="bar">
            <h2>Filtres</h2>
            <button type="button" className="close" aria-label="Fermer les filtres" onClick={() => drawer.current?.close()}>✕</button>
          </div>
          {types.length > 1 && (
            <Group label="Catégorie">
              {types.map(([id, label]) => (
                <Pill key={id} on={filters.types.includes(id)} onClick={() => change({ types: toggle(filters.types, id) })}>
                  {label}
                </Pill>
              ))}
            </Group>
          )}
          <Group label="Sélection">
            <Pill on={filters.favorites} onClick={() => change({ favorites: !filters.favorites })}>♥ Favoris</Pill>
            {seasonal && <Pill on={filters.inSeason} onClick={() => change({ inSeason: !filters.inSeason })}>De saison</Pill>}
            {(Object.entries(DIETS) as [Diet, string][]).map(([id, label]) => (
              <Pill key={id} on={filters.diet === id} onClick={() => change({ diet: filters.diet === id ? undefined : id })}>
                {label}
              </Pill>
            ))}
          </Group>
          <Group label="Origine">
            {origins.map(([id, label]) => (
              <Pill key={id} on={filters.origins.includes(id)} onClick={() => change({ origins: toggle(filters.origins, id) })}>
                {label}
              </Pill>
            ))}
          </Group>
          {themes.length > 0 && <Group label="Thème">
            {themes.map(([id, label]) => (
              <Pill key={id} on={filters.themes.includes(id)} onClick={() => change({ themes: toggle(filters.themes, id) })}>
                {label}
              </Pill>
            ))}
          </Group>}
          <Group label="Temps total, repos compris">
            {MAX_MINUTES.map((minutes) => (
              <Pill
                key={minutes}
                on={filters.maxMinutes === minutes}
                onClick={() => change({ maxMinutes: filters.maxMinutes === minutes ? undefined : minutes })}
              >
                {formatMinutes(minutes)} ou moins
              </Pill>
            ))}
          </Group>
          <Group label="Difficulté">
            {Object.entries(DIFFICULTIES).map(([id, label]) => {
              const value = Number(id) as Difficulty
              return (
                <Pill
                  key={id}
                  on={filters.difficulties.includes(value)}
                  onClick={() => change({ difficulties: toggle(filters.difficulties, value) })}
                >
                  {label}
                </Pill>
              )
            })}
          </Group>
          <details>
            <summary>Par ingrédient{filters.ingredients.length > 0 && ` (${filters.ingredients.length})`}</summary>
            <div className="pills" role="group" aria-label="Mode de recherche">
              <Pill on={!filters.fridge} onClick={() => change({ fridge: false })}>Contient tout</Pill>
              <Pill on={filters.fridge} onClick={() => change({ fridge: true })}>Avec ce que j’ai</Pill>
            </div>
            <p className="hint">
              {filters.fridge
                ? 'Coche ce que tu as. Les recettes où il manque le moins d’ingrédients passent devant.'
                : 'Seules les recettes qui contiennent tous les ingrédients cochés s’affichent.'}
            </p>
            {Object.entries(book.tags.aisles).map(([aisle, label]) => {
              const ids = Object.entries(book.ingredients)
                .filter(([id, ingredient]) => ingredient.aisle === aisle && !ingredient.staple && used.has(id))
                .map(([id]) => id)
              return ids.length > 0 && (
                <fieldset key={aisle}>
                  <legend>{label}</legend>
                  <div className="checks">
                    {ids.map((id) => (
                      <label key={id}>
                        <input
                          type="checkbox"
                          checked={filters.ingredients.includes(id)}
                          onChange={() => change({ ingredients: toggle(filters.ingredients, id) })}
                        />
                        {book.ingredients[id]?.plural ?? id}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )
            })}
          </details>
          <div className="bar bottom">
            <button type="button" className="primary" onClick={() => drawer.current?.close()}>
              {results.length === 0 ? 'Aucune recette' : `Voir ${results.length} recette${results.length > 1 ? 's' : ''}`}
            </button>
            {filtered && <button type="button" className="link" onClick={clear}>Tout effacer</button>}
          </div>
        </div>
      </dialog>

      <div className="summary">
        <span role="status">
          {results.length === 0 ? 'Aucune recette' : `${results.length} recette${results.length > 1 ? 's' : ''}`}
        </span>
        {filtered && (
          <button type="button" className="link" onClick={clear}>
            Tout effacer
          </button>
        )}
        {!ranked && !filtered && (
          <button type="button" className="link" onClick={() => saveClosed(closed.length > 0 ? [] : types.map(([id]) => id))}>
            {closed.length > 0 ? 'Tout dérouler' : 'Tout fermer'}
          </button>
        )}
      </div>
      {results.length === 0 && <p className="hint">Essaie un mot plus court, ou retire un filtre.</p>}
      {query && SECTION_PATHS.filter((path) => path !== section).map((path) => {
        const count = found.filter(({ slug }) => sectionOfRecipe(slug) === path).length
        return count > 0 && (
          <p key={path}><a href={path + query}>Voir aussi dans {SECTIONS[path].label} ({count})</a></p>
        )
      })}
      {ranked ? entries(results) : types.map(([id, label]) => {
        const chapter = results.filter(({ slug }) => book.recipes[slug]?.type === id)
        return chapter.length > 0 && (
          // Un filtre déroule tout, sans oublier les chapitres repliés : la clé repart de zéro.
          <details
            key={`${id} ${filtered}`}
            className="chapter"
            open={filtered || !closed.includes(id)}
            onToggle={({ currentTarget: { open } }) => {
              if (!filtered && open === closed.includes(id)) {
                saveClosed(open ? closed.filter((other) => other !== id) : [...closed, id])
              }
            }}
          >
            <summary><h2>{label}</h2> <span className="meta">{chapter.length}</span></summary>
            {entries(chapter)}
          </details>
        )
      })}
    </main>
  )
}
