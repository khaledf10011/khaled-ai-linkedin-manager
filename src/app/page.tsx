import { redirect } from 'next/navigation';
import { currentOwner } from '@/lib/auth';
import Dashboard from '@/components/Dashboard';
export const dynamic='force-dynamic';
export default async function Page(){const owner=await currentOwner();if(!owner)redirect('/login');return <Dashboard email={owner.email||''}/>;}
