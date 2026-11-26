-- Run after recruitment-job-details.sql. No existing jobs or dates are rewritten.
begin;

create table if not exists public.recruitment_admin_job_order (
  job_id uuid primary key references public.recruitment_jobs(id) on delete cascade,
  slot_time timestamptz not null,
  slot_id uuid not null
);
alter table public.recruitment_admin_job_order enable row level security;
revoke all on public.recruitment_admin_job_order from public, anon, authenticated;
grant select, insert, update on public.recruitment_admin_job_order to service_role;

-- Unmoved jobs (including new SQL inserts) retain their chronological slots.
create or replace view public.recruitment_admin_jobs with (security_invoker = true) as
select j.*, coalesce(o.slot_time, j.created_at) as admin_sort_time,
       coalesce(o.slot_id, j.id) as admin_sort_id
from public.recruitment_jobs j
left join public.recruitment_admin_job_order o on o.job_id = j.id
where j.status <> 'archived';
revoke all on public.recruitment_admin_jobs from public, anon, authenticated;
grant select on public.recruitment_admin_jobs to service_role;

create or replace function public.recruitment_move_admin_job(
  target_id uuid, direction text, expected_neighbor uuid
) returns void language plpgsql security invoker set search_path = '' as $$
declare neighbor uuid;
begin
  if direction is null or direction not in ('up', 'down') then
    raise exception 'Invalid move direction' using errcode = '22023';
  end if;

  -- Keep membership stable during a swap and serialize simultaneous admin moves.
  lock table public.recruitment_jobs in share mode;
  lock table public.recruitment_admin_job_order in share row exclusive mode;
  select case when direction = 'up' then prev_id else next_id end into neighbor
  from (
    select id, lag(id) over w as prev_id, lead(id) over w as next_id
    from public.recruitment_admin_jobs
    window w as (order by admin_sort_time desc, admin_sort_id desc)
  ) ordered where id = target_id;

  if not found or neighbor is null or
     (expected_neighbor is not null and neighbor <> expected_neighbor) then
    raise exception 'No matching adjacent job' using errcode = 'P0002';
  end if;

  insert into public.recruitment_admin_job_order(job_id, slot_time, slot_id)
  select case when id = target_id then neighbor else target_id end, admin_sort_time, admin_sort_id
  from public.recruitment_admin_jobs where id in (target_id, neighbor)
  on conflict (job_id) do update set slot_time = excluded.slot_time, slot_id = excluded.slot_id;
end;
$$;
revoke all on function public.recruitment_move_admin_job(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.recruitment_move_admin_job(uuid, text, uuid) to service_role;
notify pgrst, 'reload schema';
commit;
