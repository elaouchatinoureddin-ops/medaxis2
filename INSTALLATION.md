# Installer MedAxis V31

## Ce qui sera hébergé

Le dossier contient l’application Node et tous les fichiers pédagogiques. Le chemin prêt à installer utilise Docker Compose et Caddy sur le VPS, avec PostgreSQL/Auth Supabase séparés. Il ne fournit pas un PostgreSQL nu : les migrations nécessitent auth.users, auth.uid(), auth.jwt() et les rôles anon/authenticated. Aucun abonnement ni infrastructure n’a été souscrit.

## 1. Préparer les paramètres

Créer/configurer le projet Supabase et son service SMTP. Dans Auth : imposer la confirmation email, désactiver les comptes anonymes, autoriser TOTP, fixer la longueur minimale du mot de passe à 12. Définir Site URL sur l’origine HTTPS exacte du site et autoriser uniquement /auth/callback et /auth/confirm sur cette origine. Pour Google, configurer ses identifiants côté fournisseur avant de l’activer dans l’application.

Utiliser les modèles deploy/email-templates/confirmation.html et recovery.html dans Auth. Le lien de confirmation contient un token à usage unique ; il est échangé côté serveur après un clic explicite. Le lien n’est pas consommé par la simple ouverture d’un scanner email. Ne jamais journaliser les paramètres d’URL des liens Auth. Référence : https://supabase.com/docs/guides/auth/auth-email-templates . Vérifier SPF/DKIM/DMARC et l’envoi effectif avec le fournisseur SMTP choisi.

## 2. Initialiser la base

Sur une base neuve, exécuter dans la console SQL privilégiée, dans cet ordre :

1. database/001_schema.sql
2. database/002_management.sql
3. database/003_audit_campaigns.sql
4. database/004_roles_and_teams.sql
5. database/005_managed_accounts.sql

Pour une base existante, sauvegarder et appliquer seulement les migrations manquantes. Ne pas réexécuter 001 sur une base en service. Les tables commencent vides : aucune donnée de recette n’est importée. Tester une restauration séparément avant l’ouverture.

## 3. Définir le domaine et la configuration

Sur le serveur disposant de Docker Compose, décompresser dans /opt/medaxis. Copier .env.example vers .env, mettre les permissions 600 puis renseigner :

- DOMAIN et APP_ORIGIN : même domaine, origine https://… sans chemin ; créer les entrées DNS vers le VPS.
- SESSION_KEY : 64 caractères hexadécimaux aléatoires, générés sur le serveur ; ne pas partager ni publier cette valeur.
- SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY : URL HTTPS et clé publique du projet. Aucune clé service_role n’est nécessaire.
- Toutes les informations d’exploitant, d’offre, d’hébergement, de conservation et de droits : elles alimentent la page publique des conditions. Utiliser des valeurs réelles finalisées, pas des exemples.
- LEGAL_NOTICES_READY et LIVE_DATA_APPROVED : true uniquement après validation des notices et des formalités par l’exploitant. Ces paramètres n’effectuent aucune formalité.
- ACCESS_MODE=pilot pour ouvrir l’accès pédagogique aux comptes confirmés. Le mode paid nécessite des habilitations et un prestataire de paiement raccordé.

Conserver .env hors des sauvegardes publiques. Ne pas exécuter `docker compose config` dans des journaux partagés : cette commande peut afficher les secrets résolus. Génération de clé possible avec Node : `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` ; reporter la sortie uniquement dans le fichier privé.

## 4. Démarrer

Depuis le dossier du projet :

```sh
docker compose build
docker compose run --rm app node scripts/preflight.mjs
docker compose up -d
```

Le Dockerfile doit inclure scripts/ pour cette vérification ; il est livré ainsi. Caddy obtient le certificat du domaine, sous réserve d’un DNS correct et de ports 80/443 accessibles. Le port de l’application n’est pas publié. Ne pas ajouter d’alias statique vers public/, qui contournerait les contrôles d’accès.

Vérifier https://votre-domaine/health puis /ready. Le premier vérifie le processus ; le second doit renvoyer ready après application de 005 et connexion au bon projet. Une fermeture des inscriptions par configuration ne crée pas de mode de démonstration.

## 5. Initialiser le propriétaire réel

Créer un compte normal depuis /compte/, confirmer l’email, accepter les conditions. Adapter database/bootstrap_owner.sql.example avec cet email confirmé et l’exécuter dans la console SQL privilégiée. Le script refuse si un propriétaire existe déjà. Se reconnecter, configurer l’application d’authentification et valider son code. Le propriétaire crée ensuite les administrateurs, les commerciaux et leurs affectations depuis la gestion.

## 6. Vérifier avant ouverture commerciale

Tester réellement inscription, confirmation, récupération, invitation, double authentification, suppression/restauration, cloisonnement de deux équipes, progression sur deux appareils, export Excel, audio et laboratoires. Tester les refus d’accès directs aux ressources. Mesurer la charge réelle ; aucun test local ne garantit une capacité précise du VPS. Raccorder le paiement avant toute vente en ligne.

Sauvegarder et restaurer la base depuis les outils du prestataire. Sauvegarder séparément le code, la configuration Auth/SMTP et la clé de session, chiffrés et avec accès limité. Définir la supervision de /ready et la rétention des journaux. Le serveur Caddy livré n’active pas de journal d’accès HTTP, afin de ne pas stocker les liens Auth. Un contrôle externe de disponibilité peut être ajouté par l’exploitant.

Pour mettre à jour le code : sauvegarde, migrations nouvelles, `docker compose up -d --build`, puis contrôler /ready. Ne jamais remplacer la base par une base vide lors d’une mise à jour.

## Variante sans Docker

Node 22 ou 24 compatible, Nginx et service système : adapter deploy/medaxis.service et nginx.conf.example. Définir TRUSTED_PROXY_IPS=127.0.0.1,::1 et BIND_HOST=127.0.0.1 et conserver l’application inaccessible depuis l’extérieur. Installer les variables dans /etc/medaxis.env. Les mêmes migrations et vérifications s’appliquent. Ne pas utiliser simultanément cette variante et Caddy sur les mêmes ports.

Le réseau Docker réservé est 172.30.31.0/24 ; vérifier son absence de conflit avec les réseaux du VPS. Si nécessaire, modifier ensemble le sous-réseau, les adresses des deux services et TRUSTED_PROXY_IPS. La confiance dans l’adresse réelle du client est limitée au proxy Caddy.


### Compatibilité avec les emails standards

Les modèles personnalisés peuvent exiger un SMTP configuré ou une offre adaptée dans l’interface Supabase. Ne pas contourner cette restriction par un appel direct de configuration. Le site conserve les flux PKCE pour les inscriptions et récupérations initiées dans le navigateur. Pour un compte préparé par le propriétaire avec un email standard retournant une session dans le fragment URL, la page ignore ces jetons et propose une demande explicite de nouveau lien PKCE pour choisir le mot de passe. Il peut donc y avoir un second email dans ce cas. Les modèles personnalisés fournis permettent le parcours direct une fois le SMTP raccordé.

Le service email par défaut est réservé aux adresses de l’équipe Supabase et ne convient pas aux inscriptions d’élèves. Ne pas inviter les élèves dans l’équipe administrant le projet pour contourner cette limite. Référence : https://supabase.com/docs/guides/auth/auth-smtp .
