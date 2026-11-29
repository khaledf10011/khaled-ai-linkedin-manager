import { requireEnv } from './config';
export type VideoConfig={duration:15|30|60|90;aspect:'9:16'|'16:9'|'1:1';voice:boolean;music:boolean;visuals:boolean};
export function videoEdit(post:{title:string;content:string},config:VideoConfig){
 const {duration,aspect,voice,music,visuals}=config;
 // Display no more than five cards at a readable pace; posts may contain a longer voiceover script.
 const pieces=post.content.trim().split(/\n\s*\n|(?<=[.!؟。])\s+/u).map(t=>t.trim()).filter(Boolean);
 const scenes=[post.title,...pieces].slice(0,6).map(s=>s.slice(0,240));
 const len=duration/scenes.length;
 const textClips=scenes.map((text,i)=>({asset:{type:'rich-text',text,font:{size:aspect==='9:16'?44:53,color:'#F8E6BF'},align:{horizontal:'center',vertical:'middle'}},start:Number((i*len).toFixed(2)),length:Number(len.toFixed(2))}));
 const tracks:Record<string,unknown>[]=[{clips:textClips}];
 if(visuals){tracks.push({clips:scenes.map((text,i)=>({asset:{type:'image',prompt:`Cinematic editorial background for a professional educational social media video in black, gold and charcoal tones. No words or letters. Visual idea: ${text.slice(0,150)}`,model:'nano-banana-2',options:{aspectRatio:aspect,resolution:'2K'}},start:Number((i*len).toFixed(2)),length:Number(len.toFixed(2)),effect:'zoomInSlow'}))});}
 if(voice){tracks.unshift({clips:[{asset:{type:'audio',prompt:post.content.slice(0,Math.min(600,duration*9)),model:'elevenlabs-multilingual-v2',options:{voice:'Charlotte'}},start:0,length:duration}]});}
 if(music){tracks.unshift({clips:[{asset:{type:'audio',prompt:'Elegant understated corporate ambient instrumental, no singing, soft and calm',model:'elevenlabs-music',options:{forceInstrumental:true},volume:0.18},start:0,length:duration}]});}
 return {timeline:{background:'#0D1116',tracks},output:{format:'mp4',resolution:'hd',aspectRatio:aspect}};
}
export function shotstackEnvironment(){return process.env.SHOTSTACK_ENV==='v1'?'v1':'stage';}
export async function shotstack(path:string,opts:RequestInit={},env=shotstackEnvironment()){
 const res=await fetch(`https://api.shotstack.io/edit/${env}${path}`,{...opts,headers:{Accept:'application/json','x-api-key':requireEnv('SHOTSTACK_API_KEY'),...opts.headers},signal:AbortSignal.timeout(20000)});
 const data=await res.json();if(!res.ok)throw new Error(`Shotstack ${res.status}: ${JSON.stringify(data.errors||data.message||'Request rejected').slice(0,300)}`);
 return data;
}
