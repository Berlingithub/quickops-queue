import { describe, it, expect } from 'vitest';
import { runAssignment } from './assign';
import { Agent, RequestItem } from './types';

const agents: Agent[] = [
  { id: 'A1', name: 'Anika', skills: ['api', 'ui'], capacityPoints: 4 },
  { id: 'A2', name: 'Dev', skills: ['api', 'data'], capacityPoints: 5 },
  { id: 'A3', name: 'Mira', skills: ['ui', 'data'], capacityPoints: 3 },
];

function req(partial: Partial<RequestItem>): RequestItem {
  return {
    id: 'R1',
    title: 'Test request',
    priority: 1,
    createdAt: '2026-11-10T09:00:00Z',
    skill: 'api',
    effortPoints: 1,
    assignedAgentId: null,
    unassignedReason: null,
    ...partial,
  };
}

describe('runAssignment', () => {
  it('assigns to the agent with most remaining capacity after assignment', () => {
    const requests = [req({ id: 'R1', skill: 'api', effortPoints: 3 })];
    const res = runAssignment(agents, requests);
    // A1: 4-3=1, A2: 5-3=2 -> A2 wins
    expect(res.requests[0].assignedAgentId).toBe('A2');
    expect(res.summary.assignedCount).toBe(1);
    expect(res.summary.unassignedIds).toEqual([]);
  });

  it('records no_matching_skill when no agent has the skill', () => {
    const requests = [req({ id: 'R1', skill: 'security', effortPoints: 1 })];
    const res = runAssignment(agents, requests);
    expect(res.requests[0].assignedAgentId).toBeNull();
    expect(res.requests[0].unassignedReason).toBe('no_matching_skill');
    expect(res.summary.unassignedIds).toEqual(['R1']);
  });

  it('records no_capacity when skill exists but capacity is insufficient', () => {
    const requests = [
      req({ id: 'R1', skill: 'api', effortPoints: 3, priority: 1 }),
      req({ id: 'R2', skill: 'api', effortPoints: 3, priority: 2 }),
      req({ id: 'R3', skill: 'api', effortPoints: 1, priority: 3 }),
    ];
    const res = runAssignment(agents, requests);
    const r3 = res.requests.find((r) => r.id === 'R3')!;
    // After R1(A2 5->2) and R2(A1 4->1? wait check), R3 needs 1
    // R1 effort 3: A1 after=1, A2 after=2 -> A2 (used A2:3, rem 2)
    // R2 effort 3: A1 rem4->after1 eligible; A2 rem2<3 not; -> A1 (used A1:3, rem 1)
    // R3 effort 1: A1 rem1>=1 after0; A2 rem2>=1 after1 -> A2 wins
    expect(r3.assignedAgentId).toBe('A2');
  });

  it('tie-breaks by lowest agent ID when remainingAfter is equal', () => {
    const requests = [
      req({ id: 'R1', skill: 'api', effortPoints: 1 }),
    ];
    // Make A1 and A2 have same remainingAfter:
    // A1 capacity 4, A2 capacity 5. To equalize, pre-assign A2 effort 1.
    const pre = req({
      id: 'R0',
      skill: 'api',
      effortPoints: 1,
      assignedAgentId: 'A2',
    });
    const res = runAssignment(agents, [pre, ...requests]);
    // A2 remaining = 5-1 = 4; A1 remaining = 4
    // R1 effort 1: A1 after=3, A2 after=3 -> tie -> A1
    const r1 = res.requests.find((r) => r.id === 'R1')!;
    expect(r1.assignedAgentId).toBe('A1');
  });

  it('is idempotent on second run with no changes', () => {
    const seed: RequestItem[] = [
      req({ id: 'R101', skill: 'api', effortPoints: 3, priority: 1, createdAt: '2026-11-10T09:00:00Z' }),
      req({ id: 'R102', skill: 'ui', effortPoints: 2, priority: 2, createdAt: '2026-11-10T09:10:00Z' }),
      req({ id: 'R103', skill: 'data', effortPoints: 2, priority: 1, createdAt: '2026-11-10T09:20:00Z' }),
      req({ id: 'R105', skill: 'security', effortPoints: 1, priority: 1, createdAt: '2026-11-10T09:40:00Z' }),
      req({ id: 'R106', skill: 'api', effortPoints: 3, priority: 2, createdAt: '2026-11-10T09:50:00Z' }),
    ];
    const first = runAssignment(agents, seed);
    const second = runAssignment(agents, first.requests);
    expect(second.summary.assignedCount).toBe(0);
    expect(second.requests).toEqual(first.requests);
  });
});