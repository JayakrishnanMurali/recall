-- Recall — migration 0005: company dimension (FAANG targeting).
-- Maps problems to companies with a relative ask-frequency and a recency bucket
-- so the session composer can target "what this company asks, recently, most".

create table if not exists companies (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

do $$ begin
  create type company_recency as enum ('30d', '3mo', '6mo', '1y', 'older');
exception
  when duplicate_object then null;
end $$;

create table if not exists problem_companies (
  company_id uuid not null references companies (id) on delete cascade,
  problem_id uuid not null references problems (id) on delete cascade,
  -- Relative ask-frequency 0..100 (higher = asked more often at this company).
  frequency  int not null default 50,
  recency    company_recency not null default '6mo',
  primary key (company_id, problem_id)
);

create index if not exists problem_companies_company_idx on problem_companies (company_id);
create index if not exists problem_companies_problem_idx on problem_companies (problem_id);
