import type { Metadata,Viewport } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Khaled AI | LinkedIn Manager',description:'منصة خالد الشخصية لإدارة محتوى LinkedIn بعد الموافقة',manifest:'/manifest.webmanifest',robots:{index:false,follow:false},icons:{icon:'/icon.svg',apple:'/icon-180.png'}};
export const viewport:Viewport={themeColor:'#0a0b0e',width:'device-width',initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body>{children}<script dangerouslySetInnerHTML={{__html:"if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}"}} /></body></html>;}
