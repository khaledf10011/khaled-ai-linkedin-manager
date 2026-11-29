import { NextResponse } from 'next/server';

// Liveness only: never expose secret values or internal configuration publicly.
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET() {
  return NextResponse.json({status:'ok'},{
    status:200,
    headers:{'Cache-Control':'no-store'}
  });
}
