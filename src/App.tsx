import { Header } from './components.tsx'
import { Home } from './pages/Home.tsx'
import { RecipePage } from './pages/RecipePage.tsx'
import { Shopping } from './pages/Shopping.tsx'
import { book } from './recipes.ts'
import { SECTION_PATHS, SECTIONS } from './search.ts'

// Chaque lien recharge la page : l'adresse ne change jamais pendant la vie du composant.
const path = location.pathname.replace(/\/$/, '')
const slug = path.startsWith('/recettes/') ? path.slice('/recettes/'.length) : ''
const section = SECTION_PATHS.find((other) => other === (path || '/'))
const recipe = Object.hasOwn(book.recipes, slug) ? book.recipes[slug] : undefined

if (recipe) document.title = `${recipe.title} · Chef Basile`
else if (path === '/courses') document.title = 'Courses · Chef Basile'
else if (section && section !== '/') document.title = `${SECTIONS[section].label} · Chef Basile`

function Page() {
  if (section) return <Home section={section} />
  if (path === '/courses') return <Shopping />
  if (recipe) return <RecipePage slug={slug} recipe={recipe} />
  return (
    <main>
      <h1>{path.startsWith('/recettes/') ? 'Recette introuvable' : 'Page introuvable'}</h1>
      <p><a href="/">Voir toutes les recettes</a></p>
    </main>
  )
}

export default function App() {
  return (
    <>
      <Header />
      <Page />
    </>
  )
}
