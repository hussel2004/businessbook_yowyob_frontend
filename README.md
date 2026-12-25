# BusinessBook, le site

Annuaire des entreprises du Cameroun où l'on peut aussi commander, réserver et demander un devis. C'est la face visible de la plateforme : le site ne parle qu'au backend Business Book, qui parle lui-même à Business Core pour tout ce qui touche à l'activité en ligne.

Next.js 14, React 18, TypeScript, Tailwind. Français et anglais, thème clair et sombre.

## Lancer

```
npm ci
copy .env.example .env.local     # adresse du backend et du site
npm run dev                      # http://localhost:3000
```

Pour construire : `npm run build` puis `npm start`. `BACKEND_URL` et `CONSOLE_URL` sont lus à la construction ; les changer demande de reconstruire. Le site et le backend de la même branche se déploient ensemble, avec la console (`business-core/frontend`) que le site sert sous `/developpeur`.

## Vérifier

```
npm run type-check     # un texte manquant dans messages/ est une erreur
npm run lint
npm test               # règles et écrans, sans serveur
npm run test:e2e       # vrais parcours, plateforme lancée (docs/02-tests.md)
```

## Où est quoi

| Dossier | Contenu |
|---|---|
| `app/(public)` | Accueil, recherche, carte, fiche d'entreprise, promotions, catégories |
| `app/(auth)` | Connexion, inscription, mot de passe oublié, confirmation d'adresse |
| `app/(dashboard)` | Espace personnel, espace de chaque entreprise, administration |
| `components/features` | Un dossier par sujet : commandes, activité en ligne, messages, avis… |
| `components/ui` | Éléments communs : boutons, champs, fenêtres |
| `lib/api` | Un fichier par famille de routes du serveur |
| `messages` | Tous les textes, `fr.json` et `en.json` |

Suite : [ce que fait le site](docs/01-la-plateforme.md), [les tests](docs/02-tests.md).
