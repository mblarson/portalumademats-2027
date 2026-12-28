-- Private originals. Only the file gateway issues short-lived links.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('lidera-files','lidera-files',false,50000000,
 array['video/mp4','video/webm','application/pdf','image/jpeg','image/png','image/webp']);

create table portal_private.lidera_uploads(
 path text primary key, bytes bigint not null, expires_at timestamptz not null
);
revoke all on portal_private.lidera_uploads from public,anon,authenticated;

-- Serialize reservations and include pending uploads in the shared storage budget.
create function public.lidera_storage(credential text, extension text default null, bytes bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare available bigint; target text;
begin
 if public.portal_admin_access('check',credential) is distinct from 'ok' then return null; end if;
 perform pg_advisory_xact_lock(7628107);
 delete from portal_private.lidera_uploads r where expires_at<=now()
 or exists(select from storage.objects o where o.bucket_id='lidera-files' and o.name=r.path);
 available:=greatest(0,800000000-coalesce((select sum((metadata->>'size')::bigint) from storage.objects),0)
 -coalesce((select sum(r.bytes) from portal_private.lidera_uploads r),0));
 if extension in ('mp4','webm','pdf','jpg','png','webp') and bytes between 1 and least(available,50000000) then
   target:=gen_random_uuid()::text||'.'||extension;
   insert into portal_private.lidera_uploads values(target,bytes,now()+interval '2 hours');
   available:=available-bytes;
 end if;
 return jsonb_build_object('available',available,'path',target);
end $$;
revoke all on function public.lidera_storage(text,text,bigint) from public,anon,authenticated;
grant execute on function public.lidera_storage(text,text,bigint) to service_role;

-- Metadata and lessons must commit together, including when editing an existing course.
create function public.lidera_save(credential text, course jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid:=coalesce((course->>'id')::uuid,gen_random_uuid());
begin
 if public.portal_admin_access('check',credential) is distinct from 'ok' then return null; end if;
 if nullif(trim(course->>'title'),'') is null or jsonb_typeof(course->'materials') is distinct from 'array'
 or exists(select from jsonb_array_elements(course->'materials') m where nullif(trim(m->>'name'),'') is null or
 nullif(trim(m->>'link'),'') is null) then raise exception 'invalid course'; end if;
 insert into public.lidera_orientations(id,title,subtitle,comment,cover_url,is_published)
 values(cid,course->>'title',course->>'subtitle',course->>'comment',course->>'cover_url',coalesce((course->>'is_published')::boolean,false))
 on conflict(id) do update set title=excluded.title,subtitle=excluded.subtitle,comment=excluded.comment,
 cover_url=excluded.cover_url,is_published=excluded.is_published;
 delete from public.lidera_materials where orientation_id=cid;
 insert into public.lidera_materials(orientation_id,name,link,created_at)
 select cid,trim(m->>'name'),trim(m->>'link'),now()+n*interval '1 millisecond'
 from jsonb_array_elements(course->'materials') with ordinality t(m,n);
 return cid;
end $$;
revoke all on function public.lidera_save(text,jsonb) from public,authenticated;
grant execute on function public.lidera_save(text,jsonb) to anon;
