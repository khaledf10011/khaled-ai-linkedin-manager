import Login from '@/components/Login';
import { currentOwner } from '@/lib/auth';
import { redirect } from 'next/navigation';
export const dynamic='force-dynamic';
export default async function LoginPage(){if(await currentOwner())redirect('/');return <Login/>;}
