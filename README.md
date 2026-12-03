# MedAxis — dossier complet de reprise

Version des sources : V31, corrections incluses au 3 décembre 2026.

Ce dossier rassemble le code et toutes les ressources du site. Il permet de transmettre le projet à Base44 ou à un autre développeur. Il ne constitue pas une application Base44 native déjà convertie ni une mise en ligne effectuée.

## Où commencer

1. Lire REPRISE_BASE44.md pour reprendre ce projet dans Base44 / Base Code.
2. Lire ETAT_REEL_ET_RESTANT.md pour distinguer ce qui est inclus des configurations restant à terminer.
3. Pour héberger la version actuelle sur un serveur Node/Docker, suivre INSTALLATION.md.

## Contenu

- public/ : les trois matières, cours animés et voix off, illustrations, QCM, annales, simulateurs, planning et export Excel ; écrans de connexion et de gestion.
- server/ : serveur Node, sessions, authentification, droits, progression et gestion des comptes.
- database/ : schéma PostgreSQL/Supabase, règles d’accès et scripts de création sur une base neuve.
- deploy/ : HTTPS, configuration serveur et modèles de confirmation email.
- tests/ : contrôles automatisés, sans installation de comptes fictifs.
- .env.example : liste des paramètres à renseigner dans un environnement privé.
- Dockerfile et compose.yaml : hébergement de l’architecture actuelle sur un serveur compatible.
- MANIFESTE_SHA256.json : inventaire et empreinte de chaque fichier livré.

## Base de données et secrets

La base réelle reste dans le projet Supabase existant. Ce dossier contient sa structure, pas les comptes, les mots de passe ni les progressions des personnes. Réutiliser le projet existant conserve ses données. Ne pas exécuter les scripts d’installation initiale sur une base déjà en service.

Le fichier .env privé, les clés réelles, les journaux locaux et les informations personnelles de suivi ne sont pas inclus. Les paramètres privés devront être ajoutés séparément dans l’environnement de destination. Ne pas rendre le dépôt et les ressources pédagogiques publics sans décision de l’exploitant.
