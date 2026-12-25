# Lots D et E : le site devient la plateforme

Branche `dev-frontend-business-book`, avec `dev-backend-business-book` côté serveur.

Avant ce lot, le site montrait des entreprises. Il permet maintenant de leur commander quelque chose, et à elles de répondre, sans changer d'application. Business Core fait le travail derrière ; personne n'a besoin de savoir qu'il existe.

## Ce que chacun peut faire

**Visiter sans compte.** Chercher par mot, ville, catégorie ou position, en liste ou sur la carte ; ne voir que les entreprises qui vendent en ligne ; lire fiches, avis, promotions et articles.

**Avec un compte.** Commander, réserver une heure libre, demander un devis. Chaque demande donne un bon avec une référence à montrer sur place. Suivre la réponse, accepter ou refuser un devis, annuler, puis donner un avis marqué « Client vérifié ». Écrire à une entreprise et lire sa réponse.

**Pour une entreprise.** L'espace s'ouvre sur ce qui attend une réponse.

| Rôle | Peut |
|---|---|
| Employé | Traiter les demandes, répondre aux messages |
| Responsable | Aussi : la fiche, les services, les prix, la vente en ligne, les promotions, les statistiques |
| Administrateur | Aussi : l'équipe |
| Propriétaire | Aussi : ouvrir ou fermer la vente en ligne, supprimer l'entreprise |

Le menu ne montre que ce que le rôle permet, et une adresse tapée à la main donne une page qui explique pourquoi elle est fermée. Le serveur refuse de toute façon.

**Administration de la plateforme.** Contrôler les documents officiels, décider des avis signalés, suspendre un compte ou une entreprise avec un motif que la personne lit, gérer les catégories.

**Développer sur la plateforme.** « Espace développeur », en bas du menu, ouvre `/developpeur` avec la même session : types métier, applications, clés API, consommation et forfaits. L'administration y entre par « Développeurs et forfaits ».

C'est un autre programme, dans le dépôt `business-core/frontend` ; le site lui transmet ces adresses. `CONSOLE_URL` dit où il se trouve, et se lit à la construction. Un lien vers ces pages est une balise `<a>` ordinaire, pas un `<Link>` : `isOtherProgram()` fait la différence.

## Ouvrir la vente en ligne

1. Ajouter ses services, avec un prix fixe et une durée s'ils se réservent.
2. « Vente en ligne », choisir le modèle le plus proche : boutique, restaurant, salon, santé, artisan, pharmacie, autre. Il règle les demandes possibles et les horaires.
3. Un bouton « Commander », « Réserver » ou « Demander un devis » apparaît à côté de chaque service. Il dépend du prix et de la durée, et se choisit aussi à la main.

Ensuite : horaires de réservation, remises et limites automatiques, journal des opérations, pause.

## Ce que l'écran dit quand quelque chose manque

- Business Core ne répond pas : la demande est gardée, et l'écran dit qu'elle n'est **pas encore partie**. Le serveur la renvoie seul.
- Le kernel Yowyob n'a pas enregistré la vente : le bon de l'entreprise le dit. Rien n'est présenté comme transmis sans l'être.
- Le prix a changé pendant la commande : la demande est refusée et le nouveau prix s'affiche.
- Une heure vient d'être prise : la liste se recharge et demande d'en choisir une autre.

## Ce qui était faux et ne l'est plus

- Des publicités de vraies marques, écrites dans le code, et des chiffres inventés sur l'accueil : retirés. Les emplacements restent vides tant que personne n'a acheté.
- Des boutons sans effet et des pages en double (deux pages d'agences, deux de publications).
- Se déconnecter pendant un chargement pouvait reconnecter la personne à l'écran.
- La première visite téléchargeait 3 Mo de code d'avance ; seule la page « hors connexion » l'est encore. Les photos des catégories passent de 11 Mo à 750 Ko.
- Sur téléphone, les cartes au nom long débordaient de l'écran.
- Un paiement validé sur le téléphone n'était vu qu'en changeant d'onglet : il se relit maintenant seul.

## Règles pour la suite

- Un texte s'écrit dans `messages/fr.json` **et** `messages/en.json`. Une clé absente empêche de compiler, une clé d'une seule langue fait échouer un test.
- Dates, montants et notes passent par `useFormat()`.
- Une erreur du serveur s'affiche par `errorMessage(e, …)`, qui écarte les messages techniques.
- Un lien saisi par quelqu'un passe par `safeExternalUrl`, un texte mis en forme par `lib/utils/html.ts`.
- Après une action, le bouton et la confirmation portent le même mot.

## Limites

- L'argent d'une commande se règle sur place. Seuls le Boost et la publicité se paient en ligne.
- Le paiement en ligne se confirme quand le site est ouvert ; si l'onglet est fermé avant, il se confirme au retour dans la page.
- La session du kernel dure 15 minutes et ne se renouvelle pas. À la fin, le site le dit et ramène à la page où l'on était après la connexion.
- Les noms des catégories et ce qu'écrivent les entreprises ne sont pas traduits. L'espace développeur est en français seulement.
- Le fond de carte vient d'OpenStreetMap : sans Internet, les repères restent, pas le dessin.
