const express = require('express');
const { pool } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost'
];
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_ACTIVITY_TYPES = ['Call', 'Email', 'Meeting', 'Note', 'Status Change'];

function parseLeadRow(row) {
  if (!row) return null;
  let services = [];
  if (Array.isArray(row.services)) {
    services = row.services;
  } else if (typeof row.services === 'string') {
    try {
      services = JSON.parse(row.services);
    } catch {
      services = [];
    }
  }
  return {
    ...row,
    services,
    budget: Number(row.budget || 0)
  };
}

function canAccessLead(user, lead) {
  if (!lead) return false;
  if (user.role === 'admin') return true;
  return lead.assigned_to === user.id || lead.assigned_to === null;
}

router.use(requireAuth);

router.get('/stats/summary', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const whereClause = isAdmin ? '' : 'WHERE (assigned_to = $1 OR assigned_to IS NULL)';
    const params = isAdmin ? [] : [req.user.id];

    const { rows } = await pool.query(
      `SELECT status, services, budget, next_followup, assigned_to FROM leads ${whereClause}`,
      params
    );

    const today = new Date().toISOString().slice(0, 10);

    let totalLeads = rows.length;
    let newLeads = 0;
    let pipelineValue = 0;
    let wonValue = 0;
    let wonCount = 0;
    let followupsDueToday = 0;
    let overdueFollowups = 0;

    const byStatus = {};
    for (const s of VALID_STATUSES) byStatus[s] = 0;

    const byService = {};

    for (const row of rows) {
      byStatus[row.status] = (byStatus[row.status] || 0) + 1;
      if (row.status === 'New') newLeads += 1;

      const budget = Number(row.budget || 0);
      if (row.status === 'Won') {
        wonValue += budget;
        wonCount += 1;
      } else if (row.status !== 'Lost') {
        pipelineValue += budget;
      }

      if (row.next_followup && row.status !== 'Won' && row.status !== 'Lost') {
        if (row.next_followup === today) followupsDueToday += 1;
        else if (row.next_followup < today) overdueFollowups += 1;
      }

      const services = Array.isArray(row.services) ? row.services : [];
      for (const svc of services) {
        byService[svc] = (byService[svc] || 0) + 1;
      }
    }

    const actRes = await pool.query(
      `SELECT a.*, u.name AS user_name, l.client_name, l.business_name
       FROM lead_activities a
       LEFT JOIN users u ON u.id = a.user_id
       INNER JOIN leads l ON l.id = a.lead_id
       ${isAdmin ? '' : 'WHERE (l.assigned_to = $1 OR l.assigned_to IS NULL)'}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 8`,
      params
    );

    res.json({
      totalLeads,
      newLeads,
      pipelineValue,
      wonValue,
      wonCount,
      followupsDueToday,
      overdueFollowups,
      byStatus,
      byService,
      recentActivities: actRes.rows
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { status, service, priority, assigned_to, search, followup } = req.query;
    const conditions = [];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (req.user.role !== 'admin') {
      conditions.push(`(l.assigned_to = ${addParam(req.user.id)} OR l.assigned_to IS NULL)`);
    } else if (assigned_to) {
      if (assigned_to === 'unassigned') {
        conditions.push('l.assigned_to IS NULL');
      } else {
        conditions.push(`l.assigned_to = ${addParam(Number(assigned_to))}`);
      }
    }

    if (status && status !== 'All') {
      conditions.push(`l.status = ${addParam(status)}`);
    }

    if (priority && priority !== 'All') {
      conditions.push(`l.priority = ${addParam(priority)}`);
    }

    if (service && service !== 'All') {
      conditions.push(`l.services ? ${addParam(service)}`);
    }

    if (search && String(search).trim()) {
      const p = addParam(`%${String(search).trim()}%`);
      conditions.push(
        `(l.client_name ILIKE ${p} OR l.business_name ILIKE ${p} OR l.email ILIKE ${p} OR l.phone ILIKE ${p})`
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    if (followup === 'today') {
      conditions.push(`l.next_followup = ${addParam(today)} AND l.status NOT IN ('Won', 'Lost')`);
    } else if (followup === 'overdue') {
      conditions.push(`l.next_followup != '' AND l.next_followup < ${addParam(today)} AND l.status NOT IN ('Won', 'Lost')`);
    } else if (followup === 'due') {
      conditions.push(`l.next_followup != '' AND l.next_followup <= ${addParam(today)} AND l.status NOT IN ('Won', 'Lost')`);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT
        l.*,
        u.name AS assigned_name,
        c.name AS created_by_name,
        (SELECT COUNT(*)::int FROM lead_activities a WHERE a.lead_id = l.id) AS activity_count
      FROM leads l
      LEFT JOIN users u ON u.id = l.assigned_to
      LEFT JOIN users c ON c.id = l.created_by
      ${whereSql}
      ORDER BY
        CASE l.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
        l.updated_at DESC,
        l.id DESC`,
      params
    );

    res.json({ leads: rows.map(parseLeadRow) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const leadId = Number(req.params.id);
    const { rows } = await pool.query(
      `SELECT l.*, u.name AS assigned_name, c.name AS created_by_name
       FROM leads l
       LEFT JOIN users u ON u.id = l.assigned_to
       LEFT JOIN users c ON c.id = l.created_by
       WHERE l.id = $1`,
      [leadId]
    );
    const row = rows[0];

    if (!row) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    if (!canAccessLead(req.user, row)) {
      return res.status(403).json({ error: 'You do not have access to this lead' });
    }

    const actRes = await pool.query(
      `SELECT a.*, u.name AS user_name, u.role AS user_role
       FROM lead_activities a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.lead_id = $1
       ORDER BY a.created_at DESC, a.id DESC`,
      [leadId]
    );

    res.json({ lead: parseLeadRow(row), activities: actRes.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const {
      client_name,
      business_name,
      email = '',
      phone,
      website = '',
      services = [],
      budget = 0,
      source = 'Website',
      priority = 'Medium',
      status = 'New',
      assigned_to = null,
      next_followup = '',
      notes = ''
    } = req.body || {};

    if (!client_name || !business_name || !phone) {
      return res.status(400).json({ error: 'Client name, business name, and phone are required' });
    }

    const normalizedServices = Array.isArray(services)
      ? services.map((s) => String(s).trim()).filter(Boolean)
      : [];

    if (normalizedServices.length === 0) {
      return res.status(400).json({ error: 'Select at least one service interest' });
    }

    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Invalid priority' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const assignedId = assigned_to ? Number(assigned_to) : null;

    const insertRes = await pool.query(
      `INSERT INTO leads (
        client_name, business_name, email, phone, website, services, budget,
        source, priority, status, assigned_to, created_by, next_followup, notes
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING id`,
      [
        String(client_name).trim(),
        String(business_name).trim(),
        String(email).trim(),
        String(phone).trim(),
        String(website).trim(),
        JSON.stringify(normalizedServices),
        Number(budget) || 0,
        String(source).trim() || 'Website',
        priority,
        status,
        assignedId,
        req.user.id,
        String(next_followup || '').trim(),
        String(notes || '').trim()
      ]
    );

    const leadId = insertRes.rows[0].id;

    await pool.query(
      `INSERT INTO lead_activities (lead_id, user_id, type, outcome, summary)
       VALUES ($1, $2, 'Note', 'Created', $3)`,
      [leadId, req.user.id, `Lead added by ${req.user.name} (${normalizedServices.join(', ')})`]
    );

    const { rows } = await pool.query(
      `SELECT l.*, u.name AS assigned_name, c.name AS created_by_name
       FROM leads l
       LEFT JOIN users u ON u.id = l.assigned_to
       LEFT JOIN users c ON c.id = l.created_by
       WHERE l.id = $1`,
      [leadId]
    );

    res.status(201).json({ lead: parseLeadRow(rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const leadId = Number(req.params.id);
    const { rows: existingRows } = await pool.query('SELECT * FROM leads WHERE id = $1', [leadId]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    if (!canAccessLead(req.user, existing)) {
      return res.status(403).json({ error: 'You do not have access to this lead' });
    }

    const body = req.body || {};
    const isAdmin = req.user.role === 'admin';

    const nextStatus = body.status !== undefined ? body.status : existing.status;
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const nextPriority = body.priority !== undefined ? body.priority : existing.priority;
    if (!VALID_PRIORITIES.includes(nextPriority)) {
      return res.status(400).json({ error: 'Invalid priority' });
    }

    let nextAssigned = existing.assigned_to;
    if (body.assigned_to !== undefined) {
      if (isAdmin) {
        nextAssigned = body.assigned_to ? Number(body.assigned_to) : null;
      } else if (existing.assigned_to === null && Number(body.assigned_to) === req.user.id) {
        nextAssigned = req.user.id;
      }
    }

    const nextServices =
      isAdmin && Array.isArray(body.services)
        ? JSON.stringify(body.services.map((s) => String(s).trim()).filter(Boolean))
        : JSON.stringify(existing.services || []);

    await pool.query(
      `UPDATE leads SET
        client_name = $1,
        business_name = $2,
        email = $3,
        phone = $4,
        website = $5,
        services = $6::jsonb,
        budget = $7,
        source = $8,
        priority = $9,
        status = $10,
        assigned_to = $11,
        next_followup = $12,
        notes = $13,
        updated_at = NOW()
      WHERE id = $14`,
      [
        isAdmin && body.client_name !== undefined ? String(body.client_name).trim() : existing.client_name,
        isAdmin && body.business_name !== undefined ? String(body.business_name).trim() : existing.business_name,
        isAdmin && body.email !== undefined ? String(body.email).trim() : existing.email,
        isAdmin && body.phone !== undefined ? String(body.phone).trim() : existing.phone,
        isAdmin && body.website !== undefined ? String(body.website).trim() : existing.website,
        nextServices,
        body.budget !== undefined ? Number(body.budget) || 0 : existing.budget,
        isAdmin && body.source !== undefined ? String(body.source).trim() : existing.source,
        nextPriority,
        nextStatus,
        nextAssigned,
        body.next_followup !== undefined ? String(body.next_followup || '').trim() : existing.next_followup,
        body.notes !== undefined ? String(body.notes || '').trim() : existing.notes,
        leadId
      ]
    );

    if (nextStatus !== existing.status) {
      await pool.query(
        `INSERT INTO lead_activities (lead_id, user_id, type, outcome, summary)
         VALUES ($1, $2, 'Status Change', $3, $4)`,
        [leadId, req.user.id, nextStatus, `Status changed from ${existing.status} to ${nextStatus}`]
      );
    }

    const { rows } = await pool.query(
      `SELECT l.*, u.name AS assigned_name, c.name AS created_by_name
       FROM leads l
       LEFT JOIN users u ON u.id = l.assigned_to
       LEFT JOIN users c ON c.id = l.created_by
       WHERE l.id = $1`,
      [leadId]
    );

    res.json({ lead: parseLeadRow(rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const leadId = Number(req.params.id);
    const { rowCount } = await pool.query('DELETE FROM leads WHERE id = $1', [leadId]);
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/activities', async (req, res, next) => {
  try {
    const leadId = Number(req.params.id);
    const { rows: existingRows } = await pool.query('SELECT * FROM leads WHERE id = $1', [leadId]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    if (!canAccessLead(req.user, existing)) {
      return res.status(403).json({ error: 'You do not have access to this lead' });
    }

    const { type = 'Call', outcome = '', summary, next_status, next_followup } = req.body || {};

    if (!VALID_ACTIVITY_TYPES.includes(type)) {
      return res.status(400).json({ error: 'Invalid activity type' });
    }
    if (!summary || !String(summary).trim()) {
      return res.status(400).json({ error: 'Activity summary is required' });
    }

    const actRes = await pool.query(
      `INSERT INTO lead_activities (lead_id, user_id, type, outcome, summary)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [leadId, req.user.id, type, String(outcome || '').trim(), String(summary).trim()]
    );

    const updates = ['updated_at = NOW()'];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (next_status && VALID_STATUSES.includes(next_status) && next_status !== existing.status) {
      updates.push(`status = ${addParam(next_status)}`);
    }
    if (next_followup !== undefined) {
      updates.push(`next_followup = ${addParam(String(next_followup || '').trim())}`);
    }

    const idParam = addParam(leadId);
    await pool.query(`UPDATE leads SET ${updates.join(', ')} WHERE id = ${idParam}`, params);

    const { rows: activityRows } = await pool.query(
      `SELECT a.*, u.name AS user_name, u.role AS user_role
       FROM lead_activities a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.id = $1`,
      [actRes.rows[0].id]
    );

    const { rows: leadRows } = await pool.query(
      `SELECT l.*, u.name AS assigned_name, c.name AS created_by_name
       FROM leads l
       LEFT JOIN users u ON u.id = l.assigned_to
       LEFT JOIN users c ON c.id = l.created_by
       WHERE l.id = $1`,
      [leadId]
    );

    res.status(201).json({
      activity: activityRows[0],
      lead: parseLeadRow(leadRows[0])
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
