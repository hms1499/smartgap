-- Idempotent: safe to run on every deploy (npm run db:migrate)

create table if not exists assets (
  id            bigint primary key,          -- Centaur assetId
  symbol        text not null,
  name          text not null,
  slug          text,
  asset_class   text,
  logo_url      text,
  hl_coin       text,                        -- null = not on Hyperliquid
  hl_px_mult    numeric not null default 1,  -- 1/1000 for k* coins (markPx is per 1000 units)
  updated_at    timestamptz not null default now()
);

create table if not exists snapshots (
  id            bigserial primary key,
  taken_at      timestamptz not null default now(),
  trigger       text not null check (trigger in ('schedule','webhook','manual')),
  params        jsonb,                       -- signal parameters + roster size, to spot methodology changes
  centaur_ok    boolean not null,
  hl_ok         boolean not null,
  error         text
);
create index if not exists snapshots_taken_at on snapshots (taken_at desc);

-- Self-computed positioning per asset (distinct holders; one vote per trader)
create table if not exists pos_rows (
  snapshot_id   bigint references snapshots(id) on delete cascade,
  asset_id      bigint not null,
  smart_longs   int not null, smart_shorts int not null,
  rest_longs    int not null, rest_shorts  int not null,
  gap           numeric,                     -- smart net% - rest net%, null if a side is empty
  price         numeric,                     -- Centaur mark, USD-quoted only
  primary key (snapshot_id, asset_id)
);
create index if not exists pos_rows_asset on pos_rows (asset_id, snapshot_id desc);

create table if not exists hl_rows (
  snapshot_id    bigint references snapshots(id) on delete cascade,
  coin           text not null,
  funding        numeric, open_interest numeric, mark_px numeric, premium numeric, day_ntl_vlm numeric,
  primary key (snapshot_id, coin)
);

create table if not exists divergence_events (
  id                 bigserial primary key,
  asset_id           bigint not null,
  direction          text not null check (direction in ('long','short')),
  opened_snapshot_id bigint not null references snapshots(id),
  opened_at          timestamptz not null,
  closed_at          timestamptz,
  close_reason       text,
  open_gap           numeric not null,
  peak_gap           numeric not null,
  confidence         text not null,
  entry_price        numeric,
  entry_price_source text,
  ret_1d numeric, ret_7d numeric
);
create unique index if not exists one_open_event_per_asset on divergence_events (asset_id) where closed_at is null;

create table if not exists tg_chats (
  chat_id    bigint primary key,
  min_conf   text not null default 'medium',
  muted      boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists tg_watches (
  chat_id  bigint references tg_chats(chat_id) on delete cascade,
  asset_id bigint not null,
  primary key (chat_id, asset_id)
);

create table if not exists webhook_receipts (
  event_id    text primary key,
  type        text not null,
  received_at timestamptz not null default now()
);
