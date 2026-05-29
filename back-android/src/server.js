require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool, initDb } = require('./db');

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return NaN;
  }
  return Number(value);
}

function validatePayload(payload, includeNumEns = true) {
  const errors = [];

  if (includeNumEns) {
    const numEns = String(payload.numEns || '').trim();
    if (numEns.length < 1 || numEns.length > 30) {
      errors.push('numEns est obligatoire (1 a 30 caracteres).');
    }
  }

  if (!payload.nom || String(payload.nom).trim().length < 2) {
    errors.push('nom est obligatoire (min 2 caracteres).');
  }

  const nbHeures = toNumber(payload.nbHeures);
  if (!Number.isFinite(nbHeures) || nbHeures < 0) {
    errors.push('nbHeures doit etre un nombre >= 0.');
  }

  const tauxHoraire = toNumber(payload.tauxHoraire);
  if (!Number.isInteger(tauxHoraire) || tauxHoraire < 0) {
    errors.push('tauxHoraire doit etre un entier >= 0.');
  }

  return errors;
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ ok: true, message: 'API en ligne' });
  } catch (error) {
    return res.status(500).json({ ok: false, message: 'Erreur base de donnees', details: error.message });
  }
});

app.get('/api/enseignants', async (_req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        numEns AS "numEns",
        nom,
        nbHeures::float AS "nbHeures",
        tauxHoraire::int AS "tauxHoraire",
        ROUND(nbHeures * tauxHoraire)::int AS salaire
      FROM enseignant
      ORDER BY numEns ASC
      `
    );

    return res.json(result.rows);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la recuperation.', details: error.message });
  }
});

app.get('/api/stats', async (_req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        COALESCE(ROUND(SUM(nbHeures * tauxHoraire)), 0)::int AS "totalSalaire",
        COALESCE(ROUND(MIN(nbHeures * tauxHoraire)), 0)::int AS "minSalaire",
        COALESCE(ROUND(MAX(nbHeures * tauxHoraire)), 0)::int AS "maxSalaire"
      FROM enseignant
      `
    );

    return res.json(result.rows[0]);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors du calcul des statistiques.', details: error.message });
  }
});

app.post('/api/enseignants', async (req, res) => {
  const payload = req.body;
  const errors = validatePayload(payload, true);

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation invalide.', errors });
  }

  const numEns = String(payload.numEns).trim();
  const nom = String(payload.nom).trim();
  const nbHeures = Number(payload.nbHeures);
  const tauxHoraire = Number(payload.tauxHoraire);

  try {
    const result = await pool.query(
      `
      INSERT INTO enseignant (numEns, nom, nbHeures, tauxHoraire)
      VALUES ($1, $2, $3, $4)
      RETURNING
        numEns AS "numEns",
        nom,
        nbHeures::float AS "nbHeures",
        tauxHoraire::int AS "tauxHoraire",
        ROUND(nbHeures * tauxHoraire)::int AS salaire
      `,
      [numEns, nom, nbHeures, tauxHoraire]
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Ce numEns existe deja.' });
    }
    return res.status(500).json({ message: 'Erreur lors de la creation.', details: error.message });
  }
});

app.put('/api/enseignants/:numEns', async (req, res) => {
  const numEns = String(req.params.numEns || '').trim();
  if (!numEns) {
    return res.status(400).json({ message: 'numEns invalide.' });
  }

  const payload = req.body;
  const errors = validatePayload(payload, false);
  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation invalide.', errors });
  }

  const nom = String(payload.nom).trim();
  const nbHeures = Number(payload.nbHeures);
  const tauxHoraire = Number(payload.tauxHoraire);

  try {
    const result = await pool.query(
      `
      UPDATE enseignant
      SET nom = $1, nbHeures = $2, tauxHoraire = $3
      WHERE numEns = $4
      RETURNING
        numEns AS "numEns",
        nom,
        nbHeures::float AS "nbHeures",
        tauxHoraire::int AS "tauxHoraire",
        ROUND(nbHeures * tauxHoraire)::int AS salaire
      `,
      [nom, nbHeures, tauxHoraire, numEns]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Enseignant introuvable.' });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la modification.', details: error.message });
  }
});

app.delete('/api/enseignants/:numEns', async (req, res) => {
  const numEns = String(req.params.numEns || '').trim();
  if (!numEns) {
    return res.status(400).json({ message: 'numEns invalide.' });
  }

  try {
    const result = await pool.query('DELETE FROM enseignant WHERE numEns = $1 RETURNING numEns AS "numEns"', [numEns]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Enseignant introuvable.' });
    }

    return res.json({ message: 'Suppression effectuee.', numEns });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la suppression.', details: error.message });
  }
});

(async function startServer() {
  try {
    await initDb();
    app.listen(port, () => {
      console.log(`API back-android demarree sur http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Erreur au demarrage:', error.message);
    process.exit(1);
  }
})();
