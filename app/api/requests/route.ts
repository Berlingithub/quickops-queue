import { NextRequest, NextResponse } from "next/server";

import { listRequests, insertRequest } from "@/lib/db";
import { RequestItem, Skill } from "@/lib/types";
import { error } from "console";


const VALID_SKILLS: Skill[] = ['api', 'ui', 'data', 'security'];
const VALID_PRIORITIES = [1, 2, 3];

export async function GET() {
    return NextResponse.json(listRequests());
}

export async function POST(req: NextRequest) {
    let body: any;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({error: 'Invalid JSON body' }, {
            status: 400
        });
    }

    const errors: string[] = [];

    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    if (title.length < 3 || title.length > 120) {
        errors.push('title must be 3-20 characters');
    }

    const priority = body?.priority;
    if (!Number.isInteger(priority) || !VALID_PRIORITIES.includes(priority)) {
        errors.push('priority must be 1, 2, or 3');
    }

    const skill = body?.skill;
    if (typeof skill !== 'string' || !VALID_SKILLS.includes(skill as Skill)) {
        errors.push('skill must be one of: api, ui, data, security');
    }

    const effortPoints = body?.effortPoints;
    if (!Number.isInteger(effortPoints) || effortPoints < 1 || effortPoints > 5) {
        errors.push('effortPoints must be an integer from 1 to 5');
    }

    if (errors.length > 0) {
        return NextResponse.json({ error: errors.join(': '), errors}, {status: 400});
    } 
   

     const existing = listRequests();
     const maxNum = existing.reduce((max, r) => {
        const m = /^R(\d+)$/.exec(r.id);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
     }, 100);

     const id = `R${maxNum + 1}`;

     const newReq: RequestItem = {
        id, 
        title,
        priority,
        createdAt: new Date().toISOString(),
        skill: skill as Skill,
        effortPoints,
        assignedAgentId: null,
        unassignedReason: null,
     }

     insertRequest(newReq);
     return NextResponse.json(newReq, {status: 201});
}