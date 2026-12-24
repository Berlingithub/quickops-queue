import { NextResponse } from 'next/server';
import { listAgents, listRequests, saveAssignments } from '@/lib/db';
import { runAssignment } from '@/lib/assign';

export async function POST() {
  try {
    const agents = listAgents();
    const requests = listRequests();
    const { requests: updated, summary } = runAssignment(agents, requests);

    saveAssignments(
      updated.map((r) => ({
        id: r.id,
        assignedAgentId: r.assignedAgentId,
        unassignedReason: r.unassignedReason,
      }))
    );

    return NextResponse.json({
      assignedCount: summary.assignedCount,
      unassignedIds: summary.unassignedIds,
      requests: updated,
    });
  } catch (err) {
    console.error('Assignment run failed', err);
    return NextResponse.json(
      { error: 'Failed to run assignment' },
      { status: 500 }
    );
  }
}