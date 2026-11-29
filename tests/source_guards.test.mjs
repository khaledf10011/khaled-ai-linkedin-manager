import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8');
const api=readFileSync(new URL('../src/app/api/cron/publish/route.ts',import.meta.url),'utf8');
const video=readFileSync(new URL('../src/app/api/video/route.ts',import.meta.url),'utf8');
test('database guarded scheduling requires exact version approval',()=>{
 assert.match(sql,/p\.status<>'approved' or p\.approved_version is distinct from p\.version/);
 assert.match(sql,/p\.status<>'scheduled' or p\.approved_version is distinct from p\.version/);
});
test('editing a post revokes old approval at DB trigger level',()=>{
 assert.match(sql,/new\.approved_version := null/);
 assert.match(sql,/new\.approved_at := null/);
 assert.match(sql,/new\.scheduled_at := null/);
});
test('scheduler needs an Authorization secret and approved revision',()=>{
 assert.match(api,/validSecret\(req\.headers\.get\('authorization'\)/);
 assert.match(api,/p\.approved_version===p\.version/);
});
test('MP4 renderer cannot publish LinkedIn posts',()=>{
 assert.doesNotMatch(video,/publishLinkedIn|\/rest\/posts/);
 assert.match(video,/ownerOrThrow\(\)/);
});
