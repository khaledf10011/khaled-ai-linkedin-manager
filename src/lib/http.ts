import { NextResponse } from 'next/server';
export function apiError(error:unknown){
  const m=error instanceof Error?error.message:String(error);
  const status=m==='UNAUTHORIZED'?401:/Missing server configuration/.test(m)?503:400;
  return NextResponse.json({error: /Missing server configuration/.test(m)?'إعدادات الخادم غير مكتملة':m},{status,headers:{'Cache-Control':'no-store'}});
}
export function json(data:unknown,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export function requireSameOrigin(request:Request){
  const origin=request.headers.get('origin');
  // Browsers send Origin for cross-origin mutation requests; reject unexpected origins.
  if(origin && origin!==new URL(request.url).origin) throw new Error('رفض الطلب من مصدر غير موثوق');
}
