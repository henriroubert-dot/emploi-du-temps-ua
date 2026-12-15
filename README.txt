EMPLOI DU TEMPS UA — VERSION CONNECTÉE À CLOUDFLARE

FICHIERS
- index.html, style.css, app.js, manifest.json, sw.js : application à publier sur GitHub Pages.
- worker.js : code du Worker Cloudflare.

CONFIGURATION CLOUDFLARE
1. Le Worker doit contenir le code du fichier worker.js.
2. Dans Variables d'exécution et secrets, ajoute un secret :
   Nom : ICS_URL
   Valeur : ton lien ICS personnel de l'Université d'Angers.
3. Déploie le Worker.
4. Vérifie que https://ADRESSE-DU-WORKER/health affiche OK.
5. Vérifie que https://ADRESSE-DU-WORKER/calendar affiche un JSON contenant "ics" et "updatedAt".

IMPORTANT : ne publie jamais ton lien ICS personnel dans GitHub.

PUBLICATION DE L'APPLICATION
1. Dans ton dépôt GitHub existant, remplace index.html, style.css et app.js.
2. Ajoute ou remplace manifest.json et sw.js.
3. Tu peux conserver GitHub Pages activé comme avant.
4. Ouvre l'application publiée sur ton téléphone.
5. Appuie sur ⚙.
6. Colle l'adresse principale du Worker, sans /calendar.
   Exemple : https://ton-worker.ton-compte.workers.dev
7. Enregistre.

FONCTIONNEMENT
- À chaque ouverture ou actualisation, l'application demande le calendrier au Worker.
- Le Worker récupère alors les données actuelles auprès de l'Université d'Angers.
- Aucun stockage KV, jeton d'actualisation ou déclencheur quotidien n'est nécessaire.
