create table public.music_generation_evidence (
  release_id uuid primary key references public.catalog_releases(id) on delete cascade,
  receipt jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.music_generation_evidence enable row level security;
revoke all on public.music_generation_evidence from public, anon, authenticated;
grant select, insert on public.music_generation_evidence to service_role;

create function public.encore_create_generated_release(release jsonb, evidence jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  if jsonb_typeof(evidence) is distinct from 'object'
    or evidence->>'provider' is distinct from 'elevenlabs'
    or evidence->>'audioHash' is distinct from release->>'audioHash'
    or release->'manifest'->>'generationEvidenceHash' is null then
    raise exception 'generated release evidence does not match';
  end if;
  perform public.encore_create_release(release);
  insert into public.music_generation_evidence(release_id, receipt)
  values ((release->>'id')::uuid, evidence);
end $$;

revoke all on function public.encore_create_generated_release(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.encore_create_generated_release(jsonb,jsonb) to service_role;
notify pgrst, 'reload schema';
