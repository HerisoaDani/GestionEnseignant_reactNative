# back-android (Express + PostgreSQL)

API REST pour gerer la table `enseignant`:
- `numEns` (PK)
- `nom`
- `nbHeures`
- `tauxHoraire`

Le salaire est calcule via: `salaire = nbHeures * tauxHoraire`.

## 1) Prerequis

- Node.js 18+
- PostgreSQL actif
- Base `reactnative` existante

## 2) Installer et lancer

```bash
npm install
npm run start
```

API demarree sur `http://localhost:4000`.

## 3) Endpoints

- `GET /api/health`
- `GET /api/enseignants`
- `POST /api/enseignants`
- `PUT /api/enseignants/:numEns`
- `DELETE /api/enseignants/:numEns`
- `GET /api/stats`

## 4) Exemple de payload create/update

```json
{
  "numEns": 1,
  "nom": "Diallo",
  "nbHeures": 24,
  "tauxHoraire": 3500
}
```

Pour `PUT`, ne pas envoyer `numEns` dans le body: il vient de `:numEns`.

## 5) SQL

Le serveur cree automatiquement la table si elle n'existe pas.
Le script SQL est aussi disponible dans `sql/init.sql`.
