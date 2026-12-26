# HOME OS — version de test

1. Remplacer le fichier `index.html` à la racine du dépôt GitHub Pages par celui de cette archive.
2. Publier le commit puis ouvrir le site sur le même iPhone et dans le même navigateur.
3. Ne pas réimporter l’ancienne sauvegarde si les données sont déjà présentes : la version conserve les données locales du navigateur.
4. Avant tout changement important, exporter une sauvegarde JSON et la garder privée (ne pas la publier sur GitHub).

Cette version ajoute la transparence du calcul des charges réservées : chaque charge prise en compte est affichée avec sa date et son montant. Le solde de départ et les données locales ne sont pas écrasés par le déploiement.

Note : GitHub Pages héberge le code statique. Les données financières restent dans le stockage local du navigateur de l’appareil ; elles ne sont pas synchronisées entre appareils.
