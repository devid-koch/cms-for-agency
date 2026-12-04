const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

function getPgConfig(rawUrl) {
  const urlStr = rawUrl || 'postgresql://postgres:postgres@localhost:5432/agency_crm';
  const url = new URL(urlStr);
  const sslMode = url.searchParams.get('sslmode');
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  const useSsl =
    process.env.DB_SSL === 'true' ||
    (sslMode && sslMode !== 'disable') ||
    (!isLocal && sslMode !== 'disable');

  if (sslMode) {
    url.searchParams.delete('sslmode');
  }

  return {
    connectionString: url.toString(),
    ssl: useSsl ? { rejectUnauthorized: false } : false
  };
}

const pool = new Pool({
  ...getPgConfig(process.env.DATABASE_URL),
  max: 5
});

let initPromise = null;

async function initDb() {
  if (!initPromise) {
    initPromise = runInit().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function runInit() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'sales')),
      phone TEXT NOT NULL DEFAULT '',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS leads (
      id SERIAL PRIMARY KEY,
      client_name TEXT NOT NULL,
      business_name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      website TEXT NOT NULL DEFAULT '',
      services JSONB NOT NULL DEFAULT '[]'::jsonb,
      budget NUMERIC(12, 2) NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'Website',
      priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('Low', 'Medium', 'High')),
      status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost')),
      assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      next_followup TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS lead_activities (
      id SERIAL PRIMARY KEY,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      type TEXT NOT NULL CHECK(type IN ('Call', 'Email', 'Meeting', 'Note', 'Status Change')),
      outcome TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await seedIfEmpty();
}

async function seedIfEmpty() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM users');
  if (rows[0].count > 0) return;

  const adminHash = bcrypt.hashSync('admin123', 10);
  const salesHash = bcrypt.hashSync('sales123', 10);

  const adminRes = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    ['Alex Rivera', 'admin@agency.com', adminHash, 'admin', '+1 555-0100']
  );
  const sales1Res = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    ['Maya Lin', 'sales@agency.com', salesHash, 'sales', '+1 555-0101']
  );
  const sales2Res = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    ['Jordan Patel', 'jordan@agency.com', salesHash, 'sales', '+1 555-0102']
  );

  const adminId = adminRes.rows[0].id;
  const sales1Id = sales1Res.rows[0].id;
  const sales2Id = sales2Res.rows[0].id;

  const today = new Date();
  const fmtDate = (offsetDays) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };

  const sampleLeads = [
    [
      'Sarah Jenkins',
      'Bloom & Co. Florals',
      'sarah@bloomflorals.com',
      '+1 555-2041',
      'https://bloomflorals.com',
      JSON.stringify(['Website Building', 'Meta Ads Management']),
      4500,
      'Meta Ad',
      'High',
      'New',
      sales1Id,
      adminId,
      fmtDate(0),
      'Looking to rebuild Shopify/custom storefront and launch Meta retargeting ads before spring.'
    ],
    [
      'Marcus Vance',
      'Vance Logistics Group',
      'mvance@vancelogistics.io',
      '+1 555-3189',
      'https://vancelogistics.io',
      JSON.stringify(['Software Development']),
      18000,
      'Referral',
      'High',
      'Qualified',
      sales1Id,
      adminId,
      fmtDate(1),
      'Needs a custom fleet dispatch & client tracking portal.'
    ],
    [
      'Elena Rostova',
      'Aura MedSpa',
      'elena@auramedspa.com',
      '+1 555-4410',
      'https://auramedspa.com',
      JSON.stringify(['Digital Marketing', 'Meta Ads Management', 'SEO']),
      3200,
      'Website',
      'Medium',
      'Proposal Sent',
      sales2Id,
      adminId,
      fmtDate(2),
      'Monthly retainer inquiry for Meta lead gen ads and local SEO.'
    ],
    [
      'David Kim',
      'Kinetix Fitness Studio',
      'david@kinetixfit.com',
      '+1 555-5822',
      '',
      JSON.stringify(['Website Building', 'Digital Marketing']),
      6000,
      'LinkedIn',
      'Medium',
      'Contacted',
      sales2Id,
      adminId,
      fmtDate(0),
      'Opening second location; wants booking-enabled website and launch campaign.'
    ],
    [
      'Priya Nair',
      'FreshBite Cloud Kitchen',
      'priya@freshbite.co',
      '+1 555-6790',
      'https://freshbite.co',
      JSON.stringify(['Software Development', 'Website Building', 'Meta Ads Management']),
      12500,
      'Cold Outreach',
      'High',
      'Negotiation',
      sales1Id,
      adminId,
      fmtDate(-1),
      'Reviewing milestone payment schedule for ordering app + ad creatives.'
    ],
    [
      'Tomás Herrera',
      'Solis Solar Solutions',
      'tomas@solissolar.com',
      '+1 555-7745',
      'https://solissolar.com',
      JSON.stringify(['Meta Ads Management', 'Digital Marketing']),
      5000,
      'Meta Ad',
      'Low',
      'Won',
      sales2Id,
      adminId,
      '',
      'Signed 6-month Meta Ads management contract.'
    ]
  ];

  const leadIds = [];
  for (const row of sampleLeads) {
    const res = await pool.query(
      `INSERT INTO leads (
        client_name, business_name, email, phone, website, services, budget,
        source, priority, status, assigned_to, created_by, next_followup, notes
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING id`,
      row
    );
    leadIds.push(res.rows[0].id);
  }

  const insertAct = `
    INSERT INTO lead_activities (lead_id, user_id, type, outcome, summary)
    VALUES ($1, $2, $3, $4, $5)
  `;
  await pool.query(insertAct, [leadIds[1], sales1Id, 'Call', 'Interested', 'Discussed fleet size (35 trucks) and API integration needs. Scheduled technical scoping.']);
  await pool.query(insertAct, [leadIds[2], sales2Id, 'Email', 'Sent Proposal', 'Sent 3-tier monthly Meta Ads + SEO retainer proposal.']);
  await pool.query(insertAct, [leadIds[3], sales2Id, 'Call', 'Callback Requested', 'Spoke briefly; asked to call back today afternoon with website examples.']);
  await pool.query(insertAct, [leadIds[4], sales1Id, 'Meeting', 'Interested', 'Demoed past cloud kitchen ordering builds. Client requested revised timeline.']);
  await pool.query(insertAct, [leadIds[5], sales2Id, 'Status Change', 'Won', 'Contract signed and onboarding kicked off.']);
}

module.exports = { pool, initDb, getPgConfig };
