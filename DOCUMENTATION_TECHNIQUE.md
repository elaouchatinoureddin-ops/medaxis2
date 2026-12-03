# MedAxis — production V31

Ce dossier est la version de travail destinée à l’hébergement. Il ne contient aucun compte prédéfini, aucun accès de démonstration, aucun bouton de changement de profil et aucun serveur de recette. Les quatre rôles utilisent de vraies sessions et une base persistante.

## Installation

Lire INSTALLATION.md. Chemin fourni : application Node sur le VPS, HTTPS via Caddy, authentification et PostgreSQL dans le projet Supabase existant ou à créer. La base n’est pas incluse dans l’image du VPS. Les migrations SQL et les modèles email sont fournis. Le choix du fournisseur/région et ses formalités restent ceux de l’exploitant ; aucun service externe n’a été créé ni activé par ce dossier.

Renseigner le domaine, les accès du projet et le SMTP dans les services concernés avant l’ouverture. Aucun identifiant réel ni secret n’est livré. Copier seulement les fichiers statiques sur un hébergement mutualisé ne suffit pas : cette version exige le serveur Node et les migrations.

## Droits

- Propriétaire : création et modification des comptes, types de compte, affectations, suppression réversible et restauration ; journal des opérations sur les comptes.
- Administrateur : commerciaux de son équipe, leurs résultats et leur finance, campagnes et fonctions pédagogiques existantes. Aucun accès global aux autres équipes.
- Commercial : prénom, nom, email et téléphone de ses élèves affectés ; ses campagnes, ses résultats et ses commissions.
- Élève : son compte, ses contenus et sa progression.

La suppression d’un compte désactive l’accès et masque les contacts courants. Elle conserve les historiques et reste distincte d’un effacement réglementaire.

## Création des comptes

Les inscriptions publiques donnent toujours le rôle élève. Le propriétaire crée les autres comptes depuis son espace : une autorisation est enregistrée en base avant l’inscription Auth. Le destinataire confirme son adresse et choisit son mot de passe depuis son email. Le propriétaire ne connaît pas ce mot de passe. Une clé privilégiée Auth n’est pas nécessaire dans le serveur web ; les rôles et les affectations sont vérifiés en base.

Le premier propriétaire est initialisé une fois par l’installateur avec database/bootstrap_owner.sql.example, après confirmation de l’adresse réelle. Les accès propriétaire, administrateur et commercial exigent ensuite une application d’authentification. Aucun contournement n’est fourni.

## Contenu conservé

Les cours animés et leurs ressources, les trois matières, les laboratoires, les QCM, les annales, le planning, le suivi et l’export Excel sont conservés. La progression se synchronise sur le compte connecté avec gestion des conflits.

## Paramètres et limites d’ouverture

Les inscriptions restent fermées tant que la configuration et les informations de l’exploitant ne sont pas finalisées. /health vérifie le processus ; /ready vérifie la connexion et la version de la base. Le script de vérification ne remplace pas un test réel de confirmation email, de second facteur et de restauration sur les services choisis.

Google exige ses identifiants dans le fournisseur et GOOGLE_ENABLED=true. Le téléphone est un contact facultatif ; la connexion et la vérification SMS ne sont pas intégrées. Les paiements en ligne et les commissions automatiques ne sont pas raccordés : la version peut ouvrir en accès pilote, pas encaisser des abonnements sans intégration marchande. L’accès payant vérifie les habilitations existantes ; il ne crée pas de vente. Ne pas annoncer une capacité de 500 connexions simultanées sans mesure sur le serveur et les services retenus.

Le guide VERIFICATIONS.md précise les contrôles exécutés et les validations externes restant à faire.


## Vérification personnelle sur le PC

PRIVATE_ACCESS_EMAIL dans le fichier .env privé peut réserver l’application locale à une seule adresse réelle. Cette option ne crée aucun compte ni aucun droit, ne remplace ni la confirmation email ni la double authentification et n’active pas de démonstration. Elle n’est prise en compte qu’en développement, sur origine locale et avec écoute 127.0.0.1. En production, l’ouverture reste soumise à la configuration et aux informations de l’exploitant. Les conditions de cet accès personnel sont affichées séparément des conditions publiques à finaliser.
