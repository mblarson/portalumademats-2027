import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {replica} from './sync.js'

test('Offline, migração, conflitos, retomada, desmarcação e recompensas',async()=>{
 let row=null,offline=false
 const api={
  async profile(){},
  async get(){if(offline)throw Error();return structuredClone(row)},
  async put(doc,rev){
   if(rev!==row?.revision)return false
   row={...structuredClone(doc),revision:(rev||0)+1}
   return true
  }
 }
 const cache=()=>({save(x){this.data=structuredClone(x)},load(){return this.data}})
 const local=cache()
 const open=(id,c=cache())=>replica(api,c,id,()=>{},()=>{})
 const a=open('A',local),b=open('B')
 a.importGuest({read:['Gênesis 1'],target:1,position:1,unlocked:1,rewards:['jardim']})
 await a.sync()
 const rev=row.revision
 await b.sync()
 assert.equal(row.revision,rev)
 assert.deepEqual(a.load(),b.load())
 offline=true
 a.save({...a.load(),read:['Gênesis 1','Gênesis 2']})
 assert.equal(await a.sync(),false)
 b.save({...b.load(),read:['Gênesis 1','Gênesis 3']})
 offline=false
 const restarted=open('A2',local)
 await Promise.all([restarted.sync(),b.sync()])
 await restarted.sync()
 assert.equal(restarted.load().read.length,3)
 restarted.save({...restarted.load(),read:['Gênesis 2','Gênesis 3']})
 await restarted.sync()
 await b.sync()
 assert.deepEqual(b.load().read,['Gênesis 2','Gênesis 3'])
 assert.equal(b.load().unlocked,1)
 assert.equal(b.load().position,1)
 assert.deepEqual(b.load().rewards,['jardim'])
})
test('Postgres: migration, revisão e RLS de dois jogadores',async()=>{
 const db=new PGlite()
 const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002'
 await db.exec(`create role authenticated; create role anon; create schema auth;
 create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select current_setting('app.claims')::jsonb$$;
 grant usage on schema auth to authenticated;`)
 await db.exec(readFileSync('supabase/migrations/202607010001_jb.sql','utf8'))
 await db.exec(readFileSync('supabase/migrations/202607010002_jb_google.sql','utf8'))
 const google=JSON.stringify({app_metadata:{provider:'google'},amr:[{method:'oauth'}]})
 await db.exec(`set role authenticated; set app.claims='${google}'; set app.uid='${a}';
 insert into public.jb_profiles(user_id,display_name) values ('${a}','Ana');
 insert into public.jb_worlds(user_id,world_id) values ('${a}','GEN-ORIGINS');
 update public.jb_worlds set revision=2,rewards=array['seal-origins'];`)
 await assert.rejects(db.exec("update public.jb_worlds set revision=3,rewards='{}'"))
 for(const claims of [google.replace('google','github'),google.replace('oauth','password'),'{}']){
  await db.exec(`set app.claims='${claims}'`)
  for(const t of ['jb_profiles','jb_worlds'])assert.equal((await db.query('select * from '+t)).rows.length,0)
  await assert.rejects(db.exec(`insert into jb_worlds(user_id,world_id) values ('${a}','test')`))
 }
 await db.exec(`set app.claims='${google}'; set app.uid='${b}'`)
 for(const [table,col] of [['jb_profiles',"display_name='B'"],['jb_worlds','revision=3']]){
  assert.equal((await db.query('select * from '+table)).rows.length,0)
  assert.equal((await db.query('update '+table+' set '+col)).affectedRows,0)
  await assert.rejects(db.exec('delete from '+table))
 }
 await assert.rejects(db.exec(`insert into jb_worlds(user_id,world_id) values ('${a}','test')`))
 await db.exec('set role anon')
 await assert.rejects(db.exec('select * from jb_worlds'))
 await db.close()
})
