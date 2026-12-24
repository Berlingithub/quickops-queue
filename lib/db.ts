import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { Agent, RequestItem, SeedData, Skill, UnassignedReason } from './types';

const DB_PATH = path.join(process.cwd(), 'quickops.db');
const SEED_PATH = path.join(process.cwd(), 'seed.json');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      skills TEXT NOT NULL,
      capacityPoints INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      priority INTEGER NOT NULL,
      createdAt TEXT NOT NULL,
      skill TEXT NOT NULL,
      effortPoints INTEGER NOT NULL,
      assignedAgentId TEXT,
      unassignedReason TEXT
    );
  `);

  // Seed on first run
  const count = db.prepare('SELECT COUNT(*) as c FROM agents').get() as { c: number };
  if (count.c === 0 && fs.existsSync(SEED_PATH)) {
    const seed: SeedData = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));
    const insertAgent = db.prepare(
      'INSERT INTO agents (id, name, skills, capacityPoints) VALUES (?, ?, ?, ?)'
    );
    const insertReq = db.prepare(
      `INSERT INTO requests (id, title, priority, createdAt, skill, effortPoints, assignedAgentId, unassignedReason)
       VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)`
    );
    const tx = db.transaction(() => {
      for (const a of seed.agents) {
        insertAgent.run(a.id, a.name, JSON.stringify(a.skills), a.capacityPoints);
      }
      for (const r of seed.requests) {
        insertReq.run(
          r.id,
          r.title,
          r.priority,
          r.createdAt,
          r.skill,
          r.effortPoints
        );
      }
    });
    tx();
  }

  _db = db;
  return db;
}

export function listAgents(): Agent[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM agents ORDER BY id ASC').all() as any[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    skills: JSON.parse(r.skills) as Skill[],
    capacityPoints: r.capacityPoints,
  }));
}

export function listRequests(): RequestItem[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM requests ORDER BY priority ASC, createdAt ASC, id ASC')
    .all() as any[];
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    priority: r.priority as 1 | 2 | 3,
    createdAt: r.createdAt,
    skill: r.skill as Skill,
    effortPoints: r.effortPoints,
    assignedAgentId: r.assignedAgentId ?? null,
    unassignedReason: (r.unassignedReason ?? null) as UnassignedReason | null,
  }));
}

export function insertRequest(req: RequestItem): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO requests (id, title, priority, createdAt, skill, effortPoints, assignedAgentId, unassignedReason)
     VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)`
  ).run(
    req.id,
    req.title,
    req.priority,
    req.createdAt,
    req.skill,
    req.effortPoints
  );
}

export function saveAssignments(
  assignments: { id: string; assignedAgentId: string | null; unassignedReason: string | null }[]
): void {
  const db = getDb();
  const stmt = db.prepare(
    'UPDATE requests SET assignedAgentId = ?, unassignedReason = ? WHERE id = ?'
  );
  const tx = db.transaction(() => {
    for (const a of assignments) {
      stmt.run(a.assignedAgentId, a.unassignedReason, a.id);
    }
  });
  tx();
}