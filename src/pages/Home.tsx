import { useState, type ReactNode } from 'react'
import { Thumb } from '../components.tsx'
import { formatMinutes, formatNumber, totalMinutes } from '../quantity.ts'
import { book } from '../recipes.ts'
import {
  DIETS, formatFilters, hasFilters, ingredientsOf, isInSeason, MAX_MINUTES, parseFilters, search,
  type Diet, type Filters, type Result,
} from '../search.ts'
import { useFavorites } from '../storage.ts'
import { DIFFICULTIES, type Difficulty } from '../types.ts'

const today = new Date()
const all = Object.entries(book.recipes)
const used = new Set(all.flatMap(([slug]) => ingredientsOf(book, slug)))
const pick = (labels: Record<string, string>, keep: (id: string) => boolean) =>
  Object.entries(labels).filter(([id]) => keep(id))
// Une catégorie sans recette ne mènerait nulle part.
const types = pick(book.tags.types, (id) => all.some(([, recipe]) => recipe.type === id))
const origins = pick(book.tags.origins, (id) => all.some(([, recipe]) => recipe.origin === id))
const themes = pick(book.tags.themes, (id) => all.some(([, recipe]) => recipe.themes.includes(id)))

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

function Card({ slug, missing, favorite, fridge }: Result & { favorite: boolean; fridge: boolean }) {
  const recipe = book.recipes[slug]
  if (!recipe) return null
  const { types: typeLabels, origins: originLabels } = book.tags
  return (
    <li>
      <a className="card" href={`/recettes/${slug}`}>
        <Thumb slug={slug} recipe={recipe} />
        <span className="body">
          <span className="name">
            {recipe.title}
            {favorite && <span className="heart" role="img" aria-label="Favori"> ♥</span>}
          </span>
          <span className="meta">
            {[typeLabels[recipe.type], originLabels[recipe.origin ?? '']].filter(Boolean).join(' · ')}
          </span>
          <span className="meta">
            {formatMinutes(totalMinutes(book, slug))} · {formatNumber(recipe.servings.count)} {recipe.servings.unit}
          </span>
          {fridge ? (
            <span className={missing.length === 0 ? 'badge' : 'missing'}>
              {missing.length === 0
                ? 'Tu as tout'
                : `Il manque : ${missing.slice(0, 3).map((id) => book.ingredients[id]?.plural ?? id).join(', ')}${missing.length > 3 ? ` et ${missing.length - 3} de plus` : ''}`}
            </span>
          ) : (
            isInSeason(book, slug, today) && <span className="badge">De saison</span>
          )}
        </span>
      </a>
    </li>
  )
}

export function Home() {
  const [filters, setFilters] = useState(() => parseFilters(book, new URLSearchParams(location.search)))
  const favorites = useFavorites()
  const results = search(book, filters, favorites.slugs, today)
  const fridge = filters.fridge && filters.ingredients.length > 0
  const extra =
    filters.origins.length + filters.themes.length + filters.difficulties.length + (filters.maxMinutes ? 1 : 0)

  function change(patch: Partial<Filters>) {
    const next = { ...filters, ...patch }
    setFilters(next)
    const query = formatFilters(next)
    history.replaceState(null, '', query ? `/?${query}` : '/')
  }

  return (
    <main>
      <h1>Que <span className="nowrap">cuisine-t-on</span> aujourd’hui ?</h1>
      <input
        type="search"
        aria-label="Chercher une recette"
        placeholder="Nom, ingrédient, catégorie"
        value={filters.text}
        onChange={(event) => change({ text: event.target.value })}
      />

      <div className="pills scroll" role="group" aria-label="Type de recette">
        {types.map(([id, label]) => (
          <Pill key={id} on={filters.types.includes(id)} onClick={() => change({ types: toggle(filters.types, id) })}>
            {label}
          </Pill>
        ))}
      </div>
      <div className="pills scroll" role="group" aria-label="Sélections">
        <Pill on={filters.favorites} onClick={() => change({ favorites: !filters.favorites })}>♥ Favoris</Pill>
        <Pill on={filters.inSeason} onClick={() => change({ inSeason: !filters.inSeason })}>De saison</Pill>
        {(Object.entries(DIETS) as [Diet, string][]).map(([id, label]) => (
          <Pill key={id} on={filters.diet === id} onClick={() => change({ diet: filters.diet === id ? undefined : id })}>
            {label}
          </Pill>
        ))}
      </div>

      <details>
        <summary>Plus de filtres{extra > 0 && ` (${extra})`}</summary>
        <Group label="Origine">
          {origins.map(([id, label]) => (
            <Pill key={id} on={filters.origins.includes(id)} onClick={() => change({ origins: toggle(filters.origins, id) })}>
              {label}
            </Pill>
          ))}
        </Group>
        <Group label="Thème">
          {themes.map(([id, label]) => (
            <Pill key={id} on={filters.themes.includes(id)} onClick={() => change({ themes: toggle(filters.themes, id) })}>
              {label}
            </Pill>
          ))}
        </Group>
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
      </details>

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

      <div className="summary">
        <span role="status">
          {results.length === 0 ? 'Aucune recette' : `${results.length} recette${results.length > 1 ? 's' : ''}`}
        </span>
        {hasFilters(filters) && (
          <button type="button" className="link" onClick={() => change(parseFilters(book, new URLSearchParams()))}>
            Tout effacer
          </button>
        )}
      </div>
      {results.length === 0 && <p className="hint">Essaie un mot plus court, ou retire un filtre.</p>}
      <ul className="cards">
        {results.map((result) => (
          <Card key={result.slug} {...result} fridge={fridge} favorite={favorites.slugs.includes(result.slug)} />
        ))}
      </ul>
    </main>
  )
}
