alter table public.payments
  add column if not exists fintar_external_id text,
  add column if not exists fintar_payment_request_id text;

create unique index if not exists payments_fintar_external_id_unique
  on public.payments(fintar_external_id)
  where fintar_external_id is not null;

create unique index if not exists payments_fintar_payment_request_id_unique
  on public.payments(fintar_payment_request_id)
  where fintar_payment_request_id is not null;
