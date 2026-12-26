import { useEffect, useState } from 'react'
import { ShareButton, Stepper, Thumb } from '../components.tsx'
import { expand, formatAmount, formatMinutes, formatNumber, ingredientName, scale, totalMinutes } from '../quantity.ts'
import { book } from '../recipes.ts'
import { DIETS, dietOf } from '../search.ts'
import { useFavorites, useShopping } from '../storage.ts'
import { DIFFICULTIES, type Line, type Recipe } from '../types.ts'

/** Garde l'écran allumé. Renvoie faux si l'appareil refuse. */
function useWakeLock(active: boolean) {
  const [held, setHeld] = useState(true)

  useEffect(() => {
    if (!active) return
    let lock: WakeLockSentinel | undefined
    let stopped = false
    async function request() {
      // Le verrou se perd quand on quitte la page : on le reprend au retour.
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) return void next.release()
        lock = next
        setHeld(true)
      } catch {
        if (!stopped) setHeld(false)
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [active])

  return held
}

function IngredientRow({ line, factor }: { line: Line; factor: number }) {
  if ('title' in line) return <li className="group"><h3>{line.title}</h3></li>
  if ('recipe' in line) {
    const linked = book.recipes[line.recipe]
    const servings = Math.round(line.qty * factor * 100) / 100
    return (
      <li className="linked">
        <span>
          <a href={`/recettes/${line.recipe}?portions=${servings}`}>{linked?.title}</a>
          <span className="note"> pour {formatNumber(servings)} {linked?.servings.unit}</span>
          {line.note && <span className="note">, {line.note}</span>}
        </span>
      </li>
    )
  }
  const scaled = scale(line, factor)
  return (
    <li>
      <span className="amount">{formatAmount(scaled.qty, scaled.unit)}</span>
      <span>
        {ingredientName(book, scaled)}
        {line.note && <span className="note">, {line.note}</span>}
        {line.optional && <span className="note"> (facultatif)</span>}
      </span>
    </li>
  )
}

export function RecipePage({ slug, recipe }: { slug: string; recipe: Recipe }) {
  const { count, unit } = recipe.servings
  const [servings, setServings] = useState(() => {
    const asked = Number(new URLSearchParams(location.search).get('portions'))
    return asked > 0 && asked < 1000 ? asked : count
  })
  const [cooking, setCooking] = useState(false)
  const [done, setDone] = useState<number[]>([])
  const awake = useWakeLock(cooking)
  const favorites = useFavorites()
  const [shopping, saveShopping] = useShopping()

  const factor = servings / count
  const { prep, cook, rest } = recipe.minutes
  const diet = dietOf(book, slug)
  const linked = recipe.ingredients.some((line) => 'recipe' in line)
  const favorite = favorites.slugs.includes(slug)
  const listed = shopping.recipes[slug]
  const { types, origins, themes } = book.tags

  function addToShopping() {
    // Un ingrédient déjà coché redevient à acheter si une nouvelle recette en demande.
    const needed = expand(book, slug).map((line) => line.ingredient)
    saveShopping({
      recipes: { ...shopping.recipes, [slug]: servings },
      checked: shopping.checked.filter((id) => !needed.includes(id)),
    })
  }

  return (
    <main className={cooking ? 'recipe cooking' : 'recipe'}>
      <div className="intro">
        {recipe.photo && !cooking ? (
          <img
            className="photo"
            src={`/photos/${slug}.jpg`}
            alt={recipe.title}
            // Hors ligne, une grande photo jamais ouverte laisse place à sa vignette.
            onError={({ currentTarget: image }) => {
              const mini = `/photos/${slug}-mini.jpg`
              if (!image.src.endsWith(mini)) image.src = mini
            }}
          />
        ) : (
          !cooking && <Thumb slug={slug} recipe={recipe} />
        )}
        {recipe.photoCredit && !cooking && (
          <p className="credit">
            Photo :{' '}
            <a href={recipe.photoCredit.url} target="_blank" rel="noreferrer">
              {recipe.photoCredit.author}, {recipe.photoCredit.license}
            </a>
            , recadrée
          </p>
        )}
        <div>
          <h1>{recipe.title}</h1>
          {!cooking && <p>{recipe.description}</p>}
        </div>
      </div>

      {!cooking && (
        <>
          <div className="pills">
            <a className="pill" href={`/?type=${recipe.type}`}>{types[recipe.type]}</a>
            {recipe.origin && <a className="pill" href={`/?origine=${recipe.origin}`}>{origins[recipe.origin]}</a>}
            {recipe.themes.map((theme) => (
              <a key={theme} className="pill" href={`/?theme=${theme}`}>{themes[theme]}</a>
            ))}
            {diet && <a className="pill" href={`/?regime=${diet}`}>{DIETS[diet]}</a>}
          </div>
          <dl className="facts">
            <div><dt>Préparation</dt><dd>{formatMinutes(prep)}</dd></div>
            {cook && <div><dt>Cuisson</dt><dd>{formatMinutes(cook)}</dd></div>}
            {rest && <div><dt>Repos</dt><dd>{formatMinutes(rest)}</dd></div>}
            <div><dt>{linked ? 'Total, avec la base' : 'Total'}</dt><dd>{formatMinutes(totalMinutes(book, slug))}</dd></div>
            <div><dt>Difficulté</dt><dd>{DIFFICULTIES[recipe.difficulty]}</dd></div>
          </dl>
        </>
      )}

      <div className="actions">
        <button type="button" className="primary" aria-pressed={cooking} onClick={() => setCooking(!cooking)}>
          {cooking ? 'Quitter le mode cuisine' : 'Mode cuisine'}
        </button>
        {!cooking && (
          <>
            <button type="button" className="pill" aria-pressed={favorite} onClick={() => favorites.toggle(slug)}>♥ Favori</button>
            {listed === servings
              ? <a className="pill" href="/courses">Dans les courses ✓</a>
              : <button type="button" className="pill" onClick={addToShopping}>
                  {listed ? 'Mettre à jour les courses' : 'Ajouter aux courses'}
                </button>}
            <ShareButton label="Partager" data={{ title: recipe.title, url: `${location.origin}/recettes/${slug}` }} />
          </>
        )}
      </div>
      {cooking && !awake && (
        <p role="alert" className="hint">Ton appareil ne permet pas de garder l’écran allumé. Pense à régler sa mise en veille.</p>
      )}

      <div className="columns">
        <section>
          <h2>Ingrédients</h2>
          <Stepper value={servings} unit={unit} base={count} onChange={setServings} />
          {servings !== count && cook && (
            <p className="hint">Recette prévue pour {formatNumber(count)} {unit}. Adapte la taille du plat et surveille la cuisson.</p>
          )}
          <ul className="ingredients">
            {recipe.ingredients.map((line, index) => <IngredientRow key={index} line={line} factor={factor} />)}
          </ul>
        </section>
        <section>
          <h2>Étapes</h2>
          <ol className="steps">
            {recipe.steps.map((step, index) => (
              <li key={step}>
                {cooking ? (
                  <label>
                    <input
                      type="checkbox"
                      checked={done.includes(index)}
                      onChange={() => setDone(done.includes(index) ? done.filter((i) => i !== index) : [...done, index])}
                    />
                    <span>{step}</span>
                  </label>
                ) : step}
              </li>
            ))}
          </ol>
          {recipe.tips && (
            <aside>
              <h2>Bon à savoir</h2>
              {recipe.tips.map((tip) => <p key={tip}>{tip}</p>)}
            </aside>
          )}
          {recipe.source && <p className="hint">Source : {recipe.source}</p>}
          {diet && !cooking && <p className="hint">Régime déduit des ingrédients. Vérifie l’étiquette des produits transformés.</p>}
        </section>
      </div>
    </main>
  )
}
