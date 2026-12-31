-- ============================================================
-- DG Closet — initial schema (PostgreSQL / Supabase)
-- Transactional data only. Product content lives in Sanity.
-- Apply with: supabase db push  (or psql -f)
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- Admin identity & access ----------

create type admin_role as enum ('owner', 'manager', 'developer', 'team');

create table admin_users (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text not null unique
                    check (email = lower(trim(email))),
  role            admin_role not null default 'team',
  permissions     text[] not null default '{}',
  active          boolean not null default true,
  notify_dashboard boolean not null default true,
  notify_email     boolean not null default true,
  notify_push      boolean not null default false,
  created_at      timestamptz not null default now(),
  created_by      uuid references admin_users (id)
);

create table admin_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references admin_users (id) on delete cascade,
  token_hash   text not null unique,
  user_agent   text not null default '',
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  revoked_at   timestamptz
);
create index admin_sessions_user_idx on admin_sessions (user_id);

-- Single-row shared activation key (stored hashed, never plaintext)
create table activation_keys (
  id          int primary key default 1 check (id = 1),
  key_hash    text,
  pepper      text not null,
  rotated_at  timestamptz,
  updated_at  timestamptz not null default now()
);

-- ---------- Catalogue mirror (optional cache of Sanity products) ----------
create table products (
  id              text primary key,          -- sanity product id / slug
  slug            text not null unique,
  name            text not null,
  collection_slug text,
  price           integer check (price >= 0),
  published       boolean not null default false,
  payload         jsonb not null default '{}'::jsonb,
  updated_at      timestamptz not null default now()
);

-- ---------- Customers (minimal) ----------
create table customers (
  id         uuid primary key default gen_random_uuid(),
  full_name  text not null,
  email      text not null check (email = lower(trim(email))),
  phone      text not null,
  address    text not null,
  city       text not null,
  created_at timestamptz not null default now()
);
create index customers_email_idx on customers (email);

-- ---------- Orders ----------
create type order_status as enum (
  'payment_pending_verification', 'payment_rejected', 'payment_verified',
  'confirmed', 'dispatched', 'delivered', 'cancelled'
);
create type payment_status as enum ('pending', 'verified', 'rejected');

create table orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     text not null unique,
  idempotency_key  text not null unique,
  customer_id      uuid not null references customers (id),
  subtotal         integer not null check (subtotal >= 0),
  delivery_charge  integer check (delivery_charge is null or delivery_charge >= 0),
  total            integer not null check (total >= 0),
  status           order_status not null default 'payment_pending_verification',
  delivery_instructions text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index orders_status_idx on orders (status);
create index orders_created_idx on orders (created_at desc);

create table order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders (id) on delete cascade,
  product_slug text not null,
  name        text not null,
  size        text not null,
  color       text not null,
  qty         integer not null check (qty > 0),
  unit_price  integer not null check (unit_price >= 0)
);

create table payments (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null unique references orders (id) on delete cascade,
  method        text not null,
  status        payment_status not null default 'pending',
  -- private storage reference (path/key), NEVER a public URL
  proof_storage_key text,
  proof_mime    text,
  proof_size    integer,
  verified_by   uuid references admin_users (id),
  verified_at   timestamptz,
  note          text
);

create table order_status_history (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders (id) on delete cascade,
  status     order_status not null,
  note       text,
  actor_id   uuid references admin_users (id),
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on order_status_history (order_id, created_at);

create table courier_info (
  order_id       uuid primary key references orders (id) on delete cascade,
  courier_name   text,
  tracking_number text,
  tracking_url   text,
  updated_at     timestamptz not null default now()
);

-- ---------- Inventory ----------
create table inventory (
  product_slug text primary key,
  size         text not null default '',
  color        text not null default '',
  quantity     integer not null default 0 check (quantity >= 0),
  updated_at   timestamptz not null default now(),
  unique (product_slug, size, color)
);

create table inventory_movements (
  id          uuid primary key default gen_random_uuid(),
  product_slug text not null,
  size        text not null default '',
  color       text not null default '',
  delta       integer not null,
  reason      text not null,           -- order, restock, correction
  order_id    uuid references orders (id),
  actor_id    uuid references admin_users (id),
  created_at  timestamptz not null default now()
);

-- ---------- Notifications ----------
create table notifications (
  id           uuid primary key default gen_random_uuid(),
  type         text not null,
  title        text not null,
  body         text not null,          -- lock-screen safe: no PII/payment data
  order_number text,
  created_at   timestamptz not null default now(),
  read_by      uuid[] not null default '{}'
);
create index notifications_created_idx on notifications (created_at desc);

create table notification_deliveries (
  id              uuid primary key default gen_random_uuid(),
  notification_id uuid not null references notifications (id) on delete cascade,
  user_id         uuid not null references admin_users (id) on delete cascade,
  channel         text not null check (channel in ('dashboard', 'email', 'push')),
  status          text not null default 'pending', -- pending, sent, failed, skipped
  error           text,
  created_at      timestamptz not null default now(),
  unique (notification_id, user_id, channel)
);

-- ---------- Email delivery logs ----------
create table email_delivery_logs (
  id           uuid primary key default gen_random_uuid(),
  dedupe_key   text not null unique,
  event        text not null,
  recipient    text not null,
  subject      text not null,
  order_number text,
  status       text not null check (status in ('sent', 'dev_logged', 'failed')),
  provider_id  text,
  error        text,
  created_at   timestamptz not null default now()
);

-- ---------- Audit ----------
create table audit_events (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references admin_users (id),
  actor_email text,
  action     text not null,
  target     text,
  meta       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_created_idx on audit_events (created_at desc);

-- ---------- Store configuration ----------
create table store_config (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references admin_users (id),
  updated_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------
-- The application connects with the service role (bypasses RLS).
-- No anon access is granted to any table.
alter table admin_users enable row level security;
alter table admin_sessions enable row level security;
alter table activation_keys enable row level security;
alter table products enable row level security;
alter table customers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table order_status_history enable row level security;
alter table courier_info enable row level security;
alter table inventory enable row level security;
alter table inventory_movements enable row level security;
alter table notifications enable row level security;
alter table notification_deliveries enable row level security;
alter table email_delivery_logs enable row level security;
alter table audit_events enable row level security;
alter table store_config enable row level security;
