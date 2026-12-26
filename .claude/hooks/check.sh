#!/bin/bash
# Fin de tour : si le dépôt a changé, les contrôles doivent passer.
# Le code 2 renvoie l'erreur à Claude, qui corrige avant de rendre la main.
input=$(cat)
cd "$CLAUDE_PROJECT_DIR" || exit 0
# Une seule relance, pour ne pas boucler sur une erreur insoluble.
grep -q '"stop_hook_active": *true' <<<"$input" && exit 0
[ -z "$(git status --porcelain)" ] && exit 0
output=$(npm run --silent check 2>&1) && exit 0
printf 'npm run check échoue. Corrige la cause :\n%s\n' "$output" >&2
exit 2
