import { useEffect, useState } from 'react'
import { book } from './recipes.ts'

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

/** État gardé sur l'appareil. `parse` nettoie ce qui a été lu : le contenu a pu changer depuis. */
function useStored<T>(key: string, parse: (raw: unknown) => T) {
  const [raw, setRaw] = useState(() => read(key))

  useEffect(() => {
    // Un retour arrière restaure la page telle quelle, un autre onglet peut avoir modifié la valeur.
    const refresh = () => setRaw(read(key))
    window.addEventListener('pageshow', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [key])

  function save(value: T) {
    setRaw(value)
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Navigation privée ou stockage plein : la valeur vit jusqu'à la fermeture de la page.
    }
  }

  return [parse(raw), save] as const
}

const isRecipe = (slug: unknown): slug is string => typeof slug === 'string' && Object.hasOwn(book.recipes, slug)

export function useFavorites() {
  const [slugs, save] = useStored('favoris', (raw) => (Array.isArray(raw) ? raw.filter(isRecipe) : []))
  const toggle = (slug: string) =>
    save(slugs.includes(slug) ? slugs.filter((other) => other !== slug) : [...slugs, slug])
  return { slugs, toggle }
}

/** Chapitres repliés du sommaire. */
export function useClosedChapters() {
  return useStored<string[]>('chapitres-fermes', (raw) =>
    Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : [])
}

export type Shopping = { recipes: Record<string, number>; checked: string[] }

export function useShopping() {
  return useStored<Shopping>('courses', (raw) => {
    const { recipes, checked } = (raw ?? {}) as Partial<Record<keyof Shopping, unknown>>
    return {
      recipes: Object.fromEntries(
        Object.entries(recipes ?? {}).filter(([slug, servings]) => isRecipe(slug) && Number(servings) > 0),
      ),
      checked: Array.isArray(checked) ? checked.filter((id) => typeof id === 'string') : [],
    }
  })
}
