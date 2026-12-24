'use client';

import { useEffect, useState, useCallback } from 'react';

type Skill = 'api' | 'ui' | 'data' | 'security';

interface Agent {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
  usedPoints: number;
  remainingCapacity: number;
}

interface RequestItem {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  createdAt: string;
  skill: Skill;
  effortPoints: number;
  assignedAgentId: string | null;
  unassignedReason: string | null;
}

interface RunSummary {
  assignedCount: number;
  unassignedIds: string[];
}

const REASON_LABEL: Record<string, string> = {
  no_matching_skill: 'No matching skill',
  no_capacity: 'No capacity',
};

const PRIORITY_LABEL: Record<number, string> = {
  1: 'P1 · High',
  2: 'P2 · Medium',
  3: 'P3 · Low',
};

export default function HomePage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assignmentFilter, setAssignmentFilter] = useState<string>('all');

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('2');
  const [skill, setSkill] = useState<Skill>('api');
  const [effortPoints, setEffortPoints] = useState('2');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [aRes, rRes] = await Promise.all([
        fetch('/api/agents'),
        fetch('/api/requests'),
      ]);
      if (!aRes.ok || !rRes.ok) throw new Error('Failed to load data');
      setAgents(await aRes.json());
      setRequests(await rRes.json());
    } catch (e: any) {
      setError(e.message ?? 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const agentName = (id: string | null) => {
    if (!id) return null;
    const a = agents.find((x) => x.id === id);
    return a ? `${a.name} (${a.id})` : id;
  };

  const visibleRequests = requests.filter((r) => {
    if (priorityFilter !== 'all' && String(r.priority) !== priorityFilter) return false;
    if (assignmentFilter === 'assigned' && !r.assignedAgentId) return false;
    if (assignmentFilter === 'unassigned' && r.assignedAgentId) return false;
    return true;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const t = title.trim();
    if (t.length < 3 || t.length > 120) {
      setFormError('Title must be 3-120 characters.');
      return;
    }
    const p = Number(priority);
    if (![1, 2, 3].includes(p)) {
      setFormError('Priority must be 1, 2, or 3.');
      return;
    }
    const eft = Number(effortPoints);
    if (!Number.isInteger(eft) || eft < 1 || eft > 5) {
      setFormError('Effort must be an integer from 1 to 5.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: t, priority: p, skill, effortPoints: eft }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? 'Failed to create request');
        return;
      }
      setFormSuccess(`Created ${data.id}: ${data.title}`);
      setTitle('');
      setSummary(null);
      await loadData();
    } catch {
      setFormError('Network error while creating request');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRun() {
    setRunning(true);
    setSummary(null);
    setError(null);
    try {
      const res = await fetch('/api/assignments/run', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Assignment run failed');
      setSummary({ assignedCount: data.assignedCount, unassignedIds: data.unassignedIds });
      await loadData();
    } catch (e: any) {
      setError(e.message ?? 'Assignment run failed');
    } finally {
      setRunning(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">QuickOps Ops Queue</h1>
        <p className="text-sm text-gray-500">
          Request triage and deterministic assignment
        </p>
      </header>

      {error && (
        <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Agents strip */}
      <section className="mb-6 grid gap-3 sm:grid-cols-3">
        {agents.map((a) => (
          <div key={a.id} className="rounded border bg-white p-3 shadow-sm">
            <div className="font-semibold">
              {a.name} <span className="text-gray-500">({a.id})</span>
            </div>
            <div className="text-xs text-gray-600">
              Skills: {a.skills.join(', ')}
            </div>
            <div className="mt-1 text-sm">
              Capacity: {a.remainingCapacity}/{a.capacityPoints} remaining
            </div>
          </div>
        ))}
      </section>

      {/* Create form */}
      <section className="mb-6 rounded border bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Add request</h2>
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-5">
          <input
            className="sm:col-span-2 rounded border px-3 py-2 text-sm"
            placeholder="Title (3-120 chars)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="rounded border px-2 py-2 text-sm"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="1">Priority 1 (High)</option>
            <option value="2">Priority 2 (Medium)</option>
            <option value="3">Priority 3 (Low)</option>
          </select>
          <select
            className="rounded border px-2 py-2 text-sm"
            value={skill}
            onChange={(e) => setSkill(e.target.value as Skill)}
          >
            <option value="api">api</option>
            <option value="ui">ui</option>
            <option value="data">data</option>
            <option value="security">security</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={5}
              className="w-20 rounded border px-2 py-2 text-sm"
              value={effortPoints}
              onChange={(e) => setEffortPoints(e.target.value)}
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-black px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? 'Adding…' : 'Add'}
            </button>
          </div>
        </form>
        {formError && <p className="mt-2 text-sm text-red-600">{formError}</p>}
        {formSuccess && <p className="mt-2 text-sm text-green-700">{formSuccess}</p>}
      </section>

      {/* Filters + run button */}
      <section className="mb-4 flex flex-wrap items-center gap-3">
        <select
          className="rounded border px-2 py-2 text-sm"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="all">All priorities</option>
          <option value="1">Priority 1</option>
          <option value="2">Priority 2</option>
          <option value="3">Priority 3</option>
        </select>
        <select
          className="rounded border px-2 py-2 text-sm"
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value)}
        >
          <option value="all">All states</option>
          <option value="assigned">Assigned</option>
          <option value="unassigned">Unassigned</option>
        </select>
        <button
          onClick={handleRun}
          disabled={running}
          className="ml-auto rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {running ? 'Running…' : 'Run assignment'}
        </button>
      </section>

      {summary && (
        <div className="mb-4 rounded border border-blue-300 bg-blue-50 p-3 text-sm">
          Assigned <strong>{summary.assignedCount}</strong> request(s).
          {summary.unassignedIds.length > 0 && (
            <> Still unassigned: <strong>{summary.unassignedIds.join(', ')}</strong></>
          )}
        </div>
      )}

      {/* Queue */}
      {loading ? (
        <p className="text-sm text-gray-500">Loading queue…</p>
      ) : visibleRequests.length === 0 ? (
        <p className="text-sm text-gray-500">No requests match the filters.</p>
      ) : (
        <div className="overflow-x-auto rounded border bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">Priority</th>
                <th className="px-3 py-2">Skill</th>
                <th className="px-3 py-2">Effort</th>
                <th className="px-3 py-2">Assignment</th>
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 font-mono">{r.id}</td>
                  <td className="px-3 py-2">{r.title}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {PRIORITY_LABEL[r.priority]}
                  </td>
                  <td className="px-3 py-2">{r.skill}</td>
                  <td className="px-3 py-2">{r.effortPoints}</td>
                  <td className="px-3 py-2">
                    {r.assignedAgentId ? (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">
                        {agentName(r.assignedAgentId)}
                      </span>
                    ) : r.unassignedReason ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">
                        {REASON_LABEL[r.unassignedReason] ?? r.unassignedReason}
                      </span>
                    ) : (
                      <span className="text-gray-400">Unassigned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}