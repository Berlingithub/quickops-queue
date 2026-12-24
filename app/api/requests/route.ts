import { NextRequest, NextResponse } from 'next/server';
import { listRequests, insertRequest } from '@/lib/db';
import { RequestItem } from '@/lib/types';
import { validateRequestInput } from '@/lib/validate';

export async function GET() {
  return NextResponse.json(listRequests());
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const validation = validateRequestInput(body ?? {});
  if (!validation.valid || !validation.data) {
    return NextResponse.json(
      { error: validation.errors.join('; '), errors: validation.errors },
      { status: 400 }
    );
  }

  const { title, priority, skill, effortPoints } = validation.data;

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
    skill,
    effortPoints,
    createdAt: new Date().toISOString(),
    assignedAgentId: null,
    unassignedReason: null,
  };

  insertRequest(newReq);
  return NextResponse.json(newReq, { status: 201 });
}