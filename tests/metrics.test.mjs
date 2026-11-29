import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,computeMetrics} from '../src/lib/metrics.mjs';
test('CSV accepts quoted cells and rejects broken input',()=>{
 const parsed=parseCsv('post_id,views,likes,comments,reposts,notes\nabc,100,4,2,1,"hello, world"\n');
 assert.equal(parsed[0].notes,'hello, world');
 assert.throws(()=>parseCsv('post_id,views,likes\nabc,2,1'));
 assert.throws(()=>parseCsv('post_id,views,likes,comments,reposts\na,1,2,3,4,5'));
});
test('no engagement figures are inferred without uploaded metrics',()=>{
 const output=computeMetrics([{id:'a',status:'published',posted_at:'2026-11-25T08:00:00Z'}],[]);
 assert.equal(output.views,0);assert.equal(output.best.length,0);
});
test('engagement ranking uses explicit real-world rows only',()=>{
 const posts=[{id:'a',status:'published',posted_at:'2026-11-25T08:00:00Z'},{id:'b',status:'draft',posted_at:'2026-11-25T09:00:00Z'}];
 const metrics=[{post_id:'a',views:100,likes:10,comments:2,reposts:1},{post_id:'b',views:9999,likes:100,comments:0,reposts:0}];
 const result=computeMetrics(posts,metrics);
 assert.equal(result.views,100);assert.equal(result.counted,1);assert.equal(result.engagementRate,13);assert.equal(result.best.length,0);
});

test('time ranking activates only with three real published observations',()=>{
 const posts=['a','b','c'].map((id,i)=>({id,status:'published',posted_at:new Date(Date.UTC(2026,10,25+i,8)).toISOString()}));
 const metrics=posts.map((p,i)=>({post_id:p.id,views:100,likes:10+i,comments:2,reposts:1}));
 const report=computeMetrics(posts,metrics);
 assert.equal(report.counted,3);assert.ok(report.best.length>0);assert.equal(report.best[0].confidence,'very-low');
});
