# O7 Mindmap · v1

Moteur éditorial commun dérivé de Neuro Diversa. Source partagée : `frontend/src/components/mindmap` dans Pulse ; copies identiques dans Suites Mine et dans les deux Studios. Aucun nom ou contenu client n’est codé dans le moteur ; marque, thèmes initiaux, auteur et transport sont fournis par l’application hôte.

Cartes, idées, traits et brouillons sont persistés dans l’API O7 sous le tenant authentifié. Les proxys des Studios fixent le tenant côté serveur. Aucun stockage local de secours n’est utilisé. Les sauvegardes refusent les révisions périmées. Préparer à nouveau une idée retrouve son brouillon existant sans remplacer le texte retravaillé.

Les brouillons éditoriaux sont privés et distincts des campagnes, journaux et publications publiques. Copier le texte ou télécharger son Markdown permet de poursuivre dans l’éditeur du canal via les liens proposés. Aucune sauvegarde ne déclenche d’envoi, de publication ni de reconstruction du site.

## Reconstruction du widget Studio

`npm ci`, `npm run check`, puis `npm run build` dans ce dossier. React et ReactDOM sont inclus dans le bundle de production ; leurs notices de licence sont conservées à la fin de `public/mindmap.js`. Le serveur ne charge aucune dépendance React.

Test : `PLAYWRIGHT_MODULE=/chemin/playwright/index.mjs node browser-check.mjs` (Firefox, données simulées isolées). Les tests d’isolation du tenant et de révision se trouvent aussi dans `api/src/editorial`.

## Option payante

Le widget vérifie `GET /api/editorial/access` avant de monter l'éditeur. Sans autorisation, il montre l'option payante et un lien pour demander le tarif. Le proxy Studio ne transmet aucune route d'administration des accès. Chaque lecture et écriture reste également vérifiée dans l'API. EON est inclus ; Nathalie reste verrouillée jusqu'au paiement confirmé.
