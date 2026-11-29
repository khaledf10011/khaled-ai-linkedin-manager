import { createCipheriv,createDecipheriv,randomBytes } from 'node:crypto';
import { requireEnv } from './config';
function secret(){const key=Buffer.from(requireEnv('TOKEN_ENCRYPTION_KEY'),'hex');if(key.length!==32)throw new Error('TOKEN_ENCRYPTION_KEY must be 64 hex characters');return key;}
export function encryptToken(token:string){const nonce=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',secret(),nonce);const data=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);return [nonce,cipher.getAuthTag(),data].map(x=>x.toString('base64url')).join('.');}
export function decryptToken(box:string){const [a,b,c]=box.split('.');if(!a||!b||!c)throw new Error('Encrypted token is invalid');const decipher=createDecipheriv('aes-256-gcm',secret(),Buffer.from(a,'base64url'));decipher.setAuthTag(Buffer.from(b,'base64url'));return Buffer.concat([decipher.update(Buffer.from(c,'base64url')),decipher.final()]).toString('utf8');}
