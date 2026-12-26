import { ShareButton, Stepper } from '../components.tsx'
import { shoppingList } from '../quantity.ts'
import { book } from '../recipes.ts'
import { useShopping } from '../storage.ts'

export function Shopping() {
  const [{ recipes, checked }, save] = useShopping()
  const aisles = shoppingList(book, recipes)

  if (aisles.length === 0) {
    return (
      <main>
        <h1>Courses</h1>
        <p>Ta liste est vide. Ouvre une recette et choisis « Ajouter aux courses ».</p>
        <p><a href="/">Voir les recettes</a></p>
      </main>
    )
  }

  const remaining = aisles
    .map(({ label, items }) => ({ label, items: items.filter(({ ingredient }) => !checked.includes(ingredient)) }))
    .filter(({ items }) => items.length > 0)
  const text = remaining
    .map(({ label, items }) => [label, ...items.map(({ amount, name }) => `- ${[amount, name].filter(Boolean).join(' ')}`)].join('\n'))
    .join('\n\n')

  function remove(slug: string) {
    save({ recipes: Object.fromEntries(Object.entries(recipes).filter(([other]) => other !== slug)), checked })
  }

  return (
    <main>
      <h1>Courses</h1>
      <ul className="chosen">
        {Object.entries(recipes).map(([slug, servings]) => {
          const recipe = book.recipes[slug]
          return recipe && (
            <li key={slug}>
              <a href={`/recettes/${slug}?portions=${servings}`}>{recipe.title}</a>
              <Stepper
                value={servings}
                unit={recipe.servings.unit}
                base={recipe.servings.count}
                onChange={(value) => save({ recipes: { ...recipes, [slug]: value }, checked })}
              />
              <button type="button" className="link" aria-label={`Retirer ${recipe.title}`} onClick={() => remove(slug)}>Retirer</button>
            </li>
          )
        })}
      </ul>

      <div className="actions">
        {text && <ShareButton label="Envoyer la liste" data={{ title: 'Courses', text }} />}
        <button type="button" className="pill" onClick={() => save({ recipes: {}, checked: [] })}>Vider la liste</button>
      </div>

      <div className="aisles">
        {aisles.map(({ label, items }) => (
          <section key={label}>
            <h2>{label}</h2>
            <ul className="shopping">
              {items.map(({ ingredient, name, amount }) => (
                <li key={ingredient}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked.includes(ingredient)}
                      onChange={() => save({
                        recipes,
                        checked: checked.includes(ingredient)
                          ? checked.filter((id) => id !== ingredient)
                          : [...checked, ingredient],
                      })}
                    />
                    <span>{name}</span>
                    <span className="amount">{amount}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
