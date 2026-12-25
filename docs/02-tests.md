# Les tests du site

## Règles et écrans : `npm test`

Sans serveur ni Internet. `test/support.tsx` remplace le serveur : une requête qu'un test n'avait pas prévue le fait échouer, ce qui évite de croire qu'un écran marche parce que son erreur est passée inaperçue.

| Fichier | Vérifie |
|---|---|
| `__tests__/account.test.tsx` | Connexion, inscription, mots de passe, session finie |
| `__tests__/orders.test.tsx` | Commander, réserver, devis, réponses, prix changé, service indisponible |
| `__tests__/payment.test.tsx` | Confirmation d'un paiement Mobile Money |
| `__tests__/rules.test.ts` | Prix, horaires, liens, numéros, nettoyage des textes |
| `__tests__/texts.test.ts` | Français et anglais complets, avec les mêmes variables |

## Vrais parcours : `npm run test:e2e`

Un navigateur réel sur la plateforme complète : le site, les deux backends, la base et le faux kernel. Le navigateur est celui du PC (Edge), rien n'est téléchargé. Sur une autre machine : `E2E_BROWSER=chrome`.

Il faut les comptes de démonstration, et le faux kernel lancé avec les paiements factices ; sans eux, l'achat du Boost est sauté et celui d'un forfait échoue.

| Fichier | Parcours |
|---|---|
| `account.spec.ts` | S'inscrire, ouvrir le lien reçu, se connecter, oublier son mot de passe |
| `business.spec.ts` | Inscrire une entreprise, vendre, être commandé, réservé, sollicité pour un devis, noté, mis en pause, mis en avant |
| `developer.spec.ts` | Ouvrir l'espace développeur sans se reconnecter, déclarer un métier, créer une application et sa clé, appeler l'API avec, payer un forfait, bloquer un développeur |
| `life.spec.ts` | Message et réponse, rôles, invitation dans l'équipe, suspension par l'administration |
| `pages.spec.ts` | Chaque page publique sans erreur ni débordement : bureau, téléphone, anglais, sombre. Le fond de carte n'est pas téléchargé |

Les parcours créent des entreprises « Atelier … » et des comptes `@essai.local`. À lancer sur une base d'essai, jamais sur des données réelles.
