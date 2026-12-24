import { Agent, RequestItem, UnassignedReason } from './types';

export interface AssignmentSummary {
  assignedCount: number;
  unassignedIds: string[];
}

export interface AssignmentResult {
  requests: RequestItem[];
  summary: AssignmentSummary;
}

export function runAssignment(
  agents: Agent[],
  requests: RequestItem[]
): AssignmentResult {
  // Clone so we never mutate inputs
  const reqs: RequestItem[] = requests.map((r) => ({ ...r }));

  // Track used capacity across ALL requests (including already-assigned ones)
  const used = new Map<string, number>();
  for (const r of reqs) {
    if (r.assignedAgentId) {
      used.set(
        r.assignedAgentId,
        (used.get(r.assignedAgentId) ?? 0) + r.effortPoints
      );
    }
  }

  // Only unassigned requests, sorted: priority ASC, createdAt ASC, id ASC
  const pending = reqs
    .filter((r) => !r.assignedAgentId)
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.createdAt !== b.createdAt)
        return a.createdAt < b.createdAt ? -1 : 1;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });

  let assignedCount = 0;
  const unassignedIds: string[] = [];

  for (const r of pending) {
    const agentsWithSkill = agents.filter((a) => a.skills.includes(r.skill));

    if (agentsWithSkill.length === 0) {
      r.unassignedReason = 'no_matching_skill' as UnassignedReason;
      unassignedIds.push(r.id);
      continue;
    }

    const eligible = agentsWithSkill
      .map((a) => {
        const remaining = a.capacityPoints - (used.get(a.id) ?? 0);
        return {
          agent: a,
          remainingBefore: remaining,
          remainingAfter: remaining - r.effortPoints,
        };
      })
      .filter((x) => x.remainingBefore >= r.effortPoints)
      .sort((x, y) => {
        // Most remaining capacity after assignment wins
        if (y.remainingAfter !== x.remainingAfter)
          return y.remainingAfter - x.remainingAfter;
        // Tie-break: lowest agent ID
        return x.agent.id < y.agent.id ? -1 : x.agent.id > y.agent.id ? 1 : 0;
      });

    if (eligible.length === 0) {
      r.unassignedReason = 'no_capacity' as UnassignedReason;
      unassignedIds.push(r.id);
      continue;
    }

    const chosen = eligible[0].agent;
    r.assignedAgentId = chosen.id;
    r.unassignedReason = null;
    used.set(chosen.id, (used.get(chosen.id) ?? 0) + r.effortPoints);
    assignedCount++;
  }

  return { requests: reqs, summary: { assignedCount, unassignedIds } };
}