---
paths:
  - "src/**"
---

# Code du site

## React 19

- Calculer pendant le rendu. Ne jamais copier dans un `useState` ce qui se déduit des filtres, des portions ou du contenu.
- `useEffect` seulement pour un système extérieur : veille de l'écran, adresse, stockage. Toujours avec nettoyage. Une réaction à un clic va dans le gestionnaire.
- Pas de `useMemo`, `useCallback` ni `memo` sans lenteur mesurée.
- Composants fonctions, props typées, `ref` comme prop ordinaire, clés stables.
- La logique va dans `quantity.ts` ou `search.ts`, avec son test. Ces fichiers et leurs tests tournent dans Node : extension `.ts` dans les imports, ni DOM ni API de Vite.
- TypeScript sans `any`, sans `enum`.

## Navigation

- Changer de page est un vrai lien `<a href>`. Les filtres se lisent et s'écrivent avec `parseFilters` et `formatFilters`.
- Le retour arrière peut restaurer une page figée : `useStored` relit le stockage à `pageshow`.

## Interface

- Mobile d'abord. Tout marche au doigt, sans survol. Cibles d'au moins 44 px.
- HTML natif avant tout : `<button type="button">`, `<details>`, `<input type="checkbox">`, `<label>`. Une bascule expose `aria-pressed`.
- Couleurs en variables CSS dans `style.css`. Thème clair seul, choisi par Basile. Contraste AA. Focus visible.
- Ne pas compter sur la couleur seule. Polices système uniquement.
