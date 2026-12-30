import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {worlds} from './library.js'
import {merge,model} from './cloud-model.js'
import {journey} from './progress.js'

test('Revisão, cache antigo e duas cópias offline preservam a primeira conclusão',()=>{
 const m=model(),world=worlds[0]
 let doc=m.empty(),prev=m.decode(doc)
 delete doc.checkpoint_times
 const game=journey(world,{load:()=>structuredClone(prev),save:v=>{doc=m.change(doc,prev,v,'device');prev=structuredClone(v)}})
 for(const chapter of world.stages[0].chapters)game.mark(0,chapter,true)
 assert(game.finish(0).fresh)
 const first=doc.checkpoint_times['GEN-BEGIN']
 assert(first>0)
 assert(!game.finish(0).fresh)
 const second={...doc,checkpoint_times:{'GEN-BEGIN':first+86400000}}
 for(const copy of [doc,merge(second,doc),merge(doc,second)])assert.equal(m.decode(copy).checkpointTimes['GEN-BEGIN'],first)
})

test('Admin Jornada: acesso restrito, usuários, ranking, dias locais, histórico e paginação',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0')
 await db.exec(`create role anon; create role authenticated; create schema auth; create schema portal_private;
 create function portal_private.admin_active() returns boolean language sql stable as $$select coalesce(current_setting('test.admin',true)='yes',false)$$;
 create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
 create table auth.users(id uuid primary key,email text);
 grant usage on schema auth to authenticated;`)
 for(const path of ['supabase/migrations/202607010001_jb.sql'])await db.exec(readFileSync(path,'utf8'))
 await db.exec(`insert into auth.users select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'email'||i||'@example.org' from generate_series(1,28) i;
 insert into public.jb_profiles select id,'Pessoa '||right(id::text,2) from auth.users;
 create function ts(d int) returns bigint language sql stable as $$
 select extract(epoch from (((now() at time zone 'America/Campo_Grande')::date-d)::timestamp at time zone 'America/Campo_Grande'))::bigint*1000 $$;
 insert into public.jb_worlds(user_id,world_id,completed_stages,chapters)
 values ('${id(1)}','GEN-ORIGINS','{GEN-BEGIN,GEN-BEGIN,GEN-FALL,GEN-FLOOD}',
 jsonb_build_object('GEN.1',jsonb_build_object('done',true,'date',ts(4)),
 'GEN.2',jsonb_build_object('done',true,'date',ts(3)),
 'GEN.3',jsonb_build_object('done',true,'date',ts(2)),
 'GEN.4',jsonb_build_object('done',true,'date',ts(2)),
 'GEN.5',jsonb_build_object('done',true,'date',ts(2)),
 'GEN.6',jsonb_build_object('done',true,'date',ts(1)),
 'GEN.7',jsonb_build_object('done',true,'date',ts(1)),
 'GEN.8',jsonb_build_object('done',true,'date',ts(1))));`)
 await db.exec(readFileSync('../supabase/migrations/20261230000800_jornada_admin.sql','utf8'))
 const catalog=(await db.query('select * from portal_private.jb_stages')).rows
 const sort=(a,b)=>a.stage_id.localeCompare(b.stage_id)
 assert.deepEqual(catalog.sort(sort),worlds.flatMap(w=>w.stages.map(s=>({world_id:w.id,stage_id:s.id,chapters:s.chapters.map(c=>w.keys[c])}))).sort(sort))
 await db.exec(`set role authenticated; set app.uid='${id(2)}';
 insert into public.jb_worlds(user_id,world_id,completed_stages,checkpoint_times)
 values ('${id(2)}','GEN-ORIGINS','{GEN-BEGIN,GEN-FALL,GEN-FLOOD}',jsonb_build_object('GEN-BEGIN',ts(2),'GEN-FALL',ts(1),'GEN-FLOOD',ts(0)));
 set app.uid='${id(3)}';
 insert into public.jb_worlds(user_id,world_id,completed_stages,checkpoint_times)
 values ('${id(3)}','GEN-ORIGINS','{GEN-BEGIN,GEN-FALL,GEN-FLOOD}',jsonb_build_object('GEN-BEGIN',ts(2)-1,'GEN-FALL',ts(2),'GEN-FLOOD',ts(2)));
 update public.jb_worlds set revision=2,completed_stages=array_append(completed_stages,'GEN-BABEL'),checkpoint_times=jsonb_build_object('GEN-BABEL',ts(0)-1);
 update public.jb_worlds set revision=3,completed_stages=completed_stages,checkpoint_times='{}';`)
 const report=async(mode='all',term='',offset=0)=>(await db.query('select public.jornada_report($1,$2,$3) as r',[mode,term,offset])).rows[0].r
 await assert.rejects(report())
 await db.exec('set role anon')
 assert.equal(await report(),null)
 await assert.rejects(db.exec('select * from public.jb_worlds'))
 await db.exec("set test.admin='yes'")
 const all=await report(),ranking=await report('ranking'),streak=await report('streak')
 assert.equal(all.total,28);assert.equal(all.rows.length,25);assert.equal((await report('all','',25)).rows.length,3)
 assert.equal(all.ranked,3);assert.equal(all.streak,2)
 assert.deepEqual(ranking.rows.map(r=>[r.position,r.checkpoints]),[[1,4],[2,3],[2,3]])
 assert.deepEqual(streak.rows.map(r=>[r.name,r.days,r.estimated]),[['Pessoa 03',[1,2,1],false],['Pessoa 01',[1,1,1],true]])
 assert.equal((await report('ranking','EMAIL2@')).rows[0].position,2)
})
