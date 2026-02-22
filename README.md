# EcoRide - Plateforme de Covoiturage Écologique

EcoRide est une application web permettant de mettre en relation des conducteurs et des passagers pour des trajets en voiture, dans une démarche écologique et économique.

## Analyse et Choix Techniques

### Architecture
Nous avons opté pour une architecture **Monolithique Modulaire** pour ce prototype, facilitant le développement et le déploiement rapide.

*   **Backend : Node.js & Express**
    *   *Justification* : Node.js offre une excellente gestion des entrées/sorties asynchrones, idéale pour une plateforme de réservation gérant de multiples requêtes simultanées. Express fournit un cadre léger et flexible.
*   **Base de Données : SQLite**
    *   *Justification* : Pour cet environnement d'exercice, SQLite permet une persistance des données relationnelle (SQL) sans la lourdeur de configuration d'un serveur PostgreSQL ou MySQL. Le fichier `ecoride_v6.db` est portable.
*   **Frontend : Vanilla HTML/CSS/JS**
    *   *Justification* : L'utilisation de technologies natives garantit des performances optimales et une compatibilité totale sans étape de compilation (build). Cela permet de maîtriser le DOM et les appels API natifs (`fetch`).

### Sécurité
Les dispositions suivantes ont été prises pour sécuriser l'application :

1.  **Injections SQL** : Utilisation systématique de requêtes paramétrées (Prepared Statements) avec `sqlite3` pour empêcher l'injection de code malveillant dans la base de données.
2.  **Validation des Entrées** : Vérification des données côté serveur (ex: longueur mot de passe, présence des champs) avant traitement.
3.  **Isolation des Rôles** : Vérification des droits (Admin/Employé) côté serveur avant de renvoyer des données sensibles.
4.  **Note de Production** : Dans un environnement réel, les mots de passe seraient hachés (ex: `bcrypt`), le protocole HTTPS serait forcé, et des tokens JWT ou des cookies sécurisés (HttpOnly) seraient utilisés pour les sessions.

---

## Stratégie Git et Gestion de Projet

Le développement suit le flux **Gitflow simplifié** :

1.  **Branche `main`** : Code stable, prêt pour la production.
2.  **Branche `develop`** : Branche d'intégration des nouvelles fonctionnalités.
3.  **Branches `feature/nom-fonctionnalite`** : Créées depuis `develop` pour chaque User Story (ex: `feature/us-login`, `feature/us-search`).
    *   Une fois la fonctionnalité terminée et testée, elle est fusionnée (merge) dans `develop`.
    *   Une fois `develop` validée, elle est fusionnée dans `main`.

*Lien vers le gestionnaire de projet (fictif) : [Trello EcoRide Project]*

---

## Installation

1. Assurez-vous que **Node.js** est installé.
2. Ouvrez un terminal à la racine du projet.
3. Installez les dépendances :
   ```bash
   npm install express sqlite3
   ```
4. (Optionnel) Initialiser la base de données avec le script SQL :
   *   Le serveur crée automatiquement la structure au démarrage, mais vous pouvez consulter `database.sql` pour voir le schéma complet.

## Lancement de l'Application

1. Démarrez le serveur :
   ```bash
   node server.js
   ```
2. Ouvrez votre navigateur et allez sur :
   `http://localhost:3000`

## Base de Données

L'application générera automatiquement un fichier `ecoride_v6.db` contenant les tables nécessaires et un compte Administrateur par défaut.

*   **Admin** : admin@ecoride.fr / admin123