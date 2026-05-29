const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
});

async function initDb() {
  const query = `
    CREATE TABLE IF NOT EXISTS enseignant (
      numEns VARCHAR(30) PRIMARY KEY,
      nom VARCHAR(120) NOT NULL,
      nbHeures NUMERIC(10, 2) NOT NULL CHECK (nbHeures >= 0),
      tauxHoraire INTEGER NOT NULL CHECK (tauxHoraire >= 0)
    );

    -- Force manual numEns (no auto-increment) and string type for teacher code.
    ALTER TABLE enseignant ALTER COLUMN numEns TYPE VARCHAR(30) USING numEns::text;
    ALTER TABLE enseignant ALTER COLUMN tauxHoraire TYPE INTEGER USING ROUND(tauxHoraire)::INTEGER;
    ALTER TABLE enseignant ALTER COLUMN numEns DROP IDENTITY IF EXISTS;
    ALTER TABLE enseignant ALTER COLUMN numEns DROP DEFAULT;
  `;

  await pool.query(query);
}

module.exports = {
  pool,
  initDb,
};
