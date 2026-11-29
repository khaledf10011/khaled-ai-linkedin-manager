// Analytics are computed only from imported, user-supplied CSV figures.
// LinkedIn does not automatically supply these numbers to this project.
export function computeMetrics(posts,metrics){
  const source=new Map(posts.filter(p=>p.status==='published').map(p=>[p.id,p]));
  let views=0,likes=0,comments=0,reposts=0;
  const slots=new Map();
  const days=new Map();
  let counted=0;
  for(const metric of metrics){
    const post=source.get(metric.post_id);
    if(!post || !post.posted_at || ![metric.views,metric.likes,metric.comments,metric.reposts].every(n=>Number.isSafeInteger(n)&&n>=0)) continue;
    const date=new Date(post.posted_at);
    if(Number.isNaN(date.getTime()))continue;
    counted++;
    views+=metric.views;likes+=metric.likes;comments+=metric.comments;reposts+=metric.reposts;
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Riyadh',weekday:'short',hour:'2-digit',hour12:false}).formatToParts(date);
    const day=parts.find(p=>p.type==='weekday')?.value||'Sun';
    const hour=Number(parts.find(p=>p.type==='hour')?.value||0)%24;
    const k=`${day}-${hour}`;
    const stat=slots.get(k)||{day,hour,count:0,views:0,interactions:0};
    stat.count++;stat.views+=metric.views;stat.interactions+=metric.likes+metric.comments+metric.reposts;
    slots.set(k,stat);
    const daily=days.get(day)||{day,views:0,interactions:0};
    daily.views+=metric.views;daily.interactions+=metric.likes+metric.comments+metric.reposts;days.set(day,daily);
  }
  const best=counted<3?[]:[...slots.values()].filter(r=>r.views>0).map(r=>({...r,rate:r.interactions/r.views*100,confidence:r.count>=5?'moderate':r.count>=3?'low':'very-low'})).sort((a,b)=>b.rate-a.rate||b.views-a.views).slice(0,3);
  return {counted,views,likes,comments,reposts,engagementRate:views?100*(likes+comments+reposts)/views:0,best,byDay:[...days.values()]};
}

// RFC-4180-like CSV parser; quoted commas, escaped quotes and line breaks supported.
export function parseCsv(text){
 const rows=[];let row=[],value='',quoted=false;
 const data=text.replace(/^\uFEFF/,'');
 for(let i=0;i<data.length;i++){
  const c=data[i];
  if(c==='"'){
   if(quoted&&data[i+1]==='"'){value+='"';i++;}
   else quoted=!quoted;
  }else if(c===','&&!quoted){row.push(value);value='';}
  else if((c==='\n'||c==='\r')&&!quoted){
   if(c==='\r'&&data[i+1]==='\n')i++;
   row.push(value);if(row.some(cell=>cell.trim()))rows.push(row);row=[];value='';
  }else value+=c;
 }
 if(quoted)throw new Error('Invalid CSV: unclosed quote');
 row.push(value);if(row.some(cell=>cell.trim()))rows.push(row);
 if(!rows.length)return [];
 const keys=rows.shift().map(k=>k.trim().toLowerCase());
 if(new Set(keys).size!==keys.length)throw new Error('Duplicate CSV column');
 const required=['post_id','views','likes','comments','reposts'];
 if(required.some(k=>!keys.includes(k)))throw new Error('CSV requires post_id,views,likes,comments,reposts');
 return rows.map((cols,i)=>{
  if(cols.length!==keys.length)throw new Error(`CSV row ${i+2} has wrong number of fields`);
  return Object.fromEntries(keys.map((k,n)=>[k,cols[n].trim()]));
 });
}
