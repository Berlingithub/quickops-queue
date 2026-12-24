import { NextResponse } from "next/server";
import { listAgents, listRequests } from '@/lib/db';


export async function GET() {
    const agents = listAgents();
    const requests = listRequests();

   const withRemaining = agents.map((agent) => {
        const used = requests.filter((r) => r.assignedAgentId === agent.id)
        .reduce((sum, r) => sum + r.effortPoints, 0);

        return {
            ...agent,
            usedPoints: used,
            remainingCapacity: agent.capacityPoints - used,

        };
    });

    return NextResponse.json(withRemaining);
}