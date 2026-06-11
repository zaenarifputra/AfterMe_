alter table businesses add column if not exists slug text unique;
alter table businesses add column if not exists slug_change_count integer default 0;
alter table businesses add column if not exists last_slug_changed_at timestamptz;

create unique index if not exists businesses_slug_unique_idx
on businesses (slug)
where slug is not null;

update businesses
set slug = lower(regexp_replace(regexp_replace(id, '^b_', ''), '[^a-zA-Z0-9]+', '-', 'g'))
where slug is null;

update businesses
set slug_change_count = 0
where slug_change_count is null;
