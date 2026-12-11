alter table public.payments
  add column if not exists provider text not null default 'scalev',
  add column if not exists midtrans_order_id text;

create unique index if not exists payments_midtrans_order_id_unique
  on public.payments(midtrans_order_id)
  where midtrans_order_id is not null;
