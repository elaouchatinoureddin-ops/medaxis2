# État réel du projet au transfert

## Livré

Sources du site, ressources pédagogiques, serveur dynamique, schéma SQL et politiques d’accès, gestion des quatre rôles, progression, modèles email et configurations d’hébergement. Le rapport verification-production.txt contient le résultat des 37 contrôles automatisés exécutés sur cette version avant l’export.

## À terminer avant ouverture

- Authentification réelle des gestionnaires et activation initiale de leur application d’authentification ; la validation de ce parcours avec le titulaire n’est pas terminée.
- Configuration du service SMTP et vérification de la réception des invitations, confirmations et récupérations de mot de passe. Aucun envoi effectif à un nouvel administrateur n’a été confirmé.
- Création effective de l’administrateur demandé par l’exploitant : absent de la base lors du dernier contrôle réel. Les identifiants personnels ne sont pas exportés dans ce dossier.
- Domaine, URL de retour d’authentification et environnement de production.
- Conditions, exploitant légal, traitements de données et formalités applicables.
- Paiements, suivi automatique des ventes et versements des commissions : non raccordés.
- Tests réels sur la destination d’hébergement, restauration et mesure de charge.

Les tests automatisés valident des comportements de code ; ils ne prouvent pas la réception d’un email réel ou le déploiement sur Base44. Aucun projet Base44 n’a été créé, connecté ou publié lors de cette livraison.
