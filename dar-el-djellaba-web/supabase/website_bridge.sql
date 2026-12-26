-- ============================================================================
-- جسر قاعدة البيانات الآمن بين موقع «دار الجلابة» وتطبيق الهاتف (Supabase)
-- شغّل هذا الملف مرة واحدة داخل Supabase -> SQL Editor
-- ============================================================================

-- 1) Storage Bucket لصور الموديلات (قراءة عامة للزوار، رفع/حذف للمدير المسجل فقط)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "public_read_product_images" on storage.objects;
drop policy if exists "auth_insert_product_images" on storage.objects;
drop policy if exists "auth_update_product_images" on storage.objects;
drop policy if exists "auth_delete_product_images" on storage.objects;

create policy "public_read_product_images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "auth_insert_product_images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

create policy "auth_update_product_images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

create policy "auth_delete_product_images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');

-- 2) جدول وسائط الموديلات للموقع (صور، مقاسات، ألوان، وصف، نشر/إخفاء)
create table if not exists public.web_product_media (
  model_ref text primary key,
  images text[] not null default '{}',
  sizes text[] not null default '{"S","M","L","XL","XXL"}',
  colors text[] not null default '{}',
  color_images jsonb not null default '{}'::jsonb,
  out_of_stock_colors text[] not null default '{}',
  color_variants jsonb not null default '[]'::jsonb,
  description text not null default '',
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ترقية آمنة للقواعد الموجودة مسبقاً بدون حذف أي بيانات
alter table public.web_product_media
  add column if not exists color_images jsonb not null default '{}'::jsonb;
alter table public.web_product_media
  add column if not exists out_of_stock_colors text[] not null default '{}';
alter table public.web_product_media
  add column if not exists color_variants jsonb not null default '[]'::jsonb;

alter table public.web_product_media enable row level security;

drop policy if exists "public_read_published_media" on public.web_product_media;
drop policy if exists "auth_read_all_media" on public.web_product_media;
drop policy if exists "auth_insert_media" on public.web_product_media;
drop policy if exists "auth_update_media" on public.web_product_media;
drop policy if exists "auth_delete_media" on public.web_product_media;

create policy "public_read_published_media"
  on public.web_product_media for select
  to anon
  using (is_published = true);

create policy "auth_read_all_media"
  on public.web_product_media for select
  to authenticated
  using (true);

create policy "auth_insert_media"
  on public.web_product_media for insert
  to authenticated
  with check (true);

create policy "auth_update_media"
  on public.web_product_media for update
  to authenticated
  using (true)
  with check (true);

create policy "auth_delete_media"
  on public.web_product_media for delete
  to authenticated
  using (true);

-- 3) جدول طلبيات الموقع (محمي بـ RLS صارم — ممنوع قراءة أو تعديل الزوار)
create table if not exists public.web_orders (
  id text primary key,
  created_at timestamptz not null default now(),
  store_id text not null default 'dar-djellaba-bba',
  customer_name text not null,
  phone text not null,
  phone2 text default '',
  wilaya_code text not null,
  wilaya_name text not null,
  commune text default '',
  address text default '',
  model_id text default '',
  model_ref text not null,
  model_name text not null,
  size text default '',
  color text default '',
  delivery_type text not null check (delivery_type in ('stopdesk', 'home')),
  sale_price integer not null check (sale_price >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  cod_total integer not null check (cod_total >= 0),
  status text not null default 'pending',
  source text not null default 'website'
);

create index if not exists idx_web_orders_phone_ref_time
  on public.web_orders (phone, model_ref, created_at desc);

alter table public.web_orders enable row level security;

drop policy if exists "auth_read_web_orders" on public.web_orders;
create policy "auth_read_web_orders"
  on public.web_orders for select
  to authenticated
  using (true);

-- لا توجد أي سياسة INSERT/SELECT/UPDATE/DELETE لـ anon على web_orders (الإدخال يتم فقط عبر submit_web_order)

-- 4) دالة الكتالوج العام الآمن: تدمج store_snapshots.data->models مع web_product_media
-- وتستبعد تماماً purchasePrice و sales و transactions و orders و settings
drop function if exists public.get_public_catalog(text, boolean);

create or replace function public.get_public_catalog(
  p_store_id text default 'dar-djellaba-bba',
  p_include_unpublished boolean default false
)
returns table (
  id text,
  ref text,
  name text,
  fabric text,
  "salePrice" integer,
  "availableQty" integer,
  images text[],
  sizes text[],
  colors text[],
  color_images jsonb,
  out_of_stock_colors text[],
  color_variants jsonb,
  description text,
  is_published boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_models jsonb;
begin
  select coalesce(s.data->'models', '[]'::jsonb)
    into v_models
  from public.store_snapshots s
  where s.id = p_store_id
  limit 1;

  if v_models is null then
    return;
  end if;

  return query
  select
    coalesce(m->>'id', '') as id,
    coalesce(m->>'ref', '') as ref,
    coalesce(m->>'name', '') as name,
    coalesce(m->>'fabric', '') as fabric,
    greatest(0, coalesce(nullif(m->>'salePrice', '')::integer, 0)) as "salePrice",
    greatest(
      0,
      coalesce(nullif(m->>'initialQty', '')::integer, 0) -
      coalesce(nullif(m->>'soldQty', '')::integer, 0)
    ) as "availableQty",
    coalesce(w.images, '{}'::text[]) as images,
    coalesce(w.sizes, '{"S","M","L","XL","XXL"}'::text[]) as sizes,
    coalesce(w.colors, '{}'::text[]) as colors,
    coalesce(w.color_images, '{}'::jsonb) as color_images,
    coalesce(w.out_of_stock_colors, '{}'::text[]) as out_of_stock_colors,
    case
      when w.model_ref is not null then coalesce(w.color_variants, '[]'::jsonb)
      when jsonb_typeof(m->'color_variants') = 'array' then m->'color_variants'
      else '[]'::jsonb
    end as color_variants,
    coalesce(w.description, '') as description,
    coalesce(w.is_published, true) as is_published
  from jsonb_array_elements(v_models) as m
  left join public.web_product_media w
    on lower(w.model_ref) = lower(coalesce(m->>'ref', ''))
  where coalesce(m->>'ref', '') <> ''
    and (p_include_unpublished or coalesce(w.is_published, true) = true);
end;
$$;

revoke all on function public.get_public_catalog(text, boolean) from public;
grant execute on function public.get_public_catalog(text, boolean) to anon, authenticated;

-- 5) دالة إرسال طلبية COD من الموقع (مع قفل FOR UPDATE وحماية السعر ومنع التكرار)
create or replace function public.submit_web_order(
  p_store_id text,
  p_customer_name text,
  p_phone text,
  p_phone2 text,
  p_wilaya_code text,
  p_wilaya_name text,
  p_commune text,
  p_address text,
  p_model_ref text,
  p_size text,
  p_color text,
  p_delivery_type text,
  p_delivery_fee integer,
  p_return_fee integer default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_phone text;
  v_clean_phone2 text;
  v_snapshot_data jsonb;
  v_models jsonb;
  v_model jsonb;
  v_model_id text;
  v_model_name text;
  v_sale_price integer;
  v_available integer;
  v_delivery_fee integer;
  v_return_fee integer;
  v_cod_total integer;
  v_order_id text;
  v_now_ms bigint;
  v_today text;
  v_note text;
  v_app_order jsonb;
  v_orders jsonb;
  v_recent_exists boolean;
begin
  v_clean_phone := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_clean_phone2 := regexp_replace(coalesce(p_phone2, ''), '[^0-9]', '', 'g');

  if v_clean_phone !~ '^0[567][0-9]{8}$' then
    raise exception 'INVALID_PHONE: رقم الهاتف الجزائري يجب أن يبدأ بـ 05 أو 06 أو 07 ويتكون من 10 أرقام';
  end if;

  if length(trim(coalesce(p_customer_name, ''))) < 2 then
    raise exception 'INVALID_NAME: يرجى إدخال الاسم الكامل';
  end if;

  if p_delivery_type not in ('stopdesk', 'home') then
    raise exception 'INVALID_DELIVERY_TYPE: نوع التوصيل غير صالح';
  end if;

  -- منع السبام: نفس الهاتف ونفس الموديل خلال 10 دقائق
  select exists (
    select 1 from public.web_orders o
    where o.phone = v_clean_phone
      and lower(o.model_ref) = lower(trim(coalesce(p_model_ref, '')))
      and o.created_at > now() - interval '10 minutes'
  ) into v_recent_exists;

  if v_recent_exists then
    raise exception 'DUPLICATE_ORDER: تم استلام طلبية مماثلة قبل قليل، سنتصل بك لتأكيدها';
  end if;

  -- قفل صف store_snapshots لمنع التضارب عند وصول طلبيات متزامنة
  select s.data
    into v_snapshot_data
  from public.store_snapshots s
  where s.id = coalesce(nullif(trim(p_store_id), ''), 'dar-djellaba-bba')
  for update;

  if v_snapshot_data is null then
    raise exception 'STORE_NOT_FOUND: المتجر غير مهيأ بعد في قاعدة البيانات';
  end if;

  v_models := coalesce(v_snapshot_data->'models', '[]'::jsonb);

  select elem
    into v_model
  from jsonb_array_elements(v_models) as elem
  where lower(coalesce(elem->>'ref', '')) = lower(trim(coalesce(p_model_ref, '')))
  limit 1;

  if v_model is null then
    raise exception 'MODEL_NOT_FOUND: الموديل غير متوفر حالياً';
  end if;

  v_model_id := coalesce(v_model->>'id', '');
  v_model_name := coalesce(v_model->>'name', '');
  v_sale_price := greatest(0, coalesce(nullif(v_model->>'salePrice', '')::integer, 0));
  v_available := greatest(
    0,
    coalesce(nullif(v_model->>'initialQty', '')::integer, 0) -
    coalesce(nullif(v_model->>'soldQty', '')::integer, 0)
  );

  if v_available <= 0 then
    raise exception 'OUT_OF_STOCK: عذراً، نفذت كمية هذا الموديل حالياً';
  end if;

  v_delivery_fee := greatest(0, coalesce(p_delivery_fee, 0));
  v_return_fee := greatest(0, coalesce(p_return_fee, 50));
  v_cod_total := v_sale_price + v_delivery_fee;

  v_now_ms := (extract(epoch from now()) * 1000)::bigint;
  v_today := to_char(now() at time zone 'Africa/Algiers', 'YYYY-MM-DD');
  v_order_id := 'web-' || v_now_ms || '-' || substr(md5(random()::text), 1, 5);

  insert into public.web_orders (
    id, store_id, customer_name, phone, phone2,
    wilaya_code, wilaya_name, commune, address,
    model_id, model_ref, model_name, size, color,
    delivery_type, sale_price, delivery_fee, cod_total,
    status, source
  ) values (
    v_order_id,
    coalesce(nullif(trim(p_store_id), ''), 'dar-djellaba-bba'),
    trim(p_customer_name),
    v_clean_phone,
    v_clean_phone2,
    lpad(trim(p_wilaya_code), 2, '0'),
    trim(p_wilaya_name),
    trim(coalesce(p_commune, '')),
    trim(coalesce(p_address, '')),
    v_model_id,
    coalesce(v_model->>'ref', trim(p_model_ref)),
    v_model_name,
    trim(coalesce(p_size, '')),
    trim(coalesce(p_color, '')),
    p_delivery_type,
    v_sale_price,
    v_delivery_fee,
    v_cod_total,
    'pending',
    'website'
  );

  v_note := trim(concat_ws(' | ',
    case when trim(coalesce(p_size, '')) <> '' then 'المقاس: ' || trim(p_size) end,
    case when trim(coalesce(p_color, '')) <> '' then 'اللون: ' || trim(p_color) end,
    case when trim(coalesce(p_commune, '')) <> '' then 'البلدية: ' || trim(p_commune) end,
    case when trim(coalesce(p_address, '')) <> '' then 'العنوان: ' || trim(p_address) end,
    case when v_clean_phone2 <> '' then 'هاتف 2: ' || v_clean_phone2 end,
    'التوصيل: ' || v_delivery_fee || ' دج (المجموع COD: ' || v_cod_total || ' دج)'
  ));

  -- بنية الطلبية المطابقة تماماً لتطبيق الهاتف (تصل بحالة new ليؤكدها المدير أولاً)
  v_app_order := jsonb_build_object(
    'id', v_order_id,
    'date', v_today,
    'timestamp', v_now_ms,
    'updatedAt', v_now_ms,
    'customerName', trim(p_customer_name),
    'phone', v_clean_phone,
    'phone2', v_clean_phone2,
    'wilayaCode', lpad(trim(p_wilaya_code), 2, '0'),
    'wilayaName', trim(p_wilaya_name),
    'commune', trim(coalesce(p_commune, '')),
    'address', trim(coalesce(p_address, '')),
    'modelId', v_model_id,
    'modelRef', coalesce(v_model->>'ref', trim(p_model_ref)),
    'modelName', v_model_name,
    'size', trim(coalesce(p_size, '')),
    'color', trim(coalesce(p_color, '')),
    'deliveryType', p_delivery_type,
    'salePrice', v_sale_price,
    'deliveryFee', v_delivery_fee,
    'codTotal', v_cod_total,
    'returnFee', v_return_fee,
    'status', 'new',
    'stockDeducted', false,
    'source', 'website',
    'note', v_note
  );

  v_orders := coalesce(v_snapshot_data->'orders', '[]'::jsonb);

  update public.store_snapshots
  set
    data = jsonb_set(v_snapshot_data, '{orders}', jsonb_build_array(v_app_order) || v_orders, true),
    device_label = 'موقع دار الجلابة',
    updated_at = now()
  where id = coalesce(nullif(trim(p_store_id), ''), 'dar-djellaba-bba');

  return jsonb_build_object(
    'ok', true,
    'orderId', v_order_id,
    'modelRef', coalesce(v_model->>'ref', trim(p_model_ref)),
    'modelName', v_model_name,
    'salePrice', v_sale_price,
    'deliveryFee', v_delivery_fee,
    'codTotal', v_cod_total,
    'wilayaCode', lpad(trim(p_wilaya_code), 2, '0'),
    'wilayaName', trim(p_wilaya_name),
    'deliveryType', p_delivery_type,
    'status', 'new'
  );
end;
$$;

revoke all on function public.submit_web_order(text, text, text, text, text, text, text, text, text, text, text, text, integer, integer) from public;
grant execute on function public.submit_web_order(text, text, text, text, text, text, text, text, text, text, text, text, integer, integer) to anon, authenticated;

-- ============================================================================
-- ملاحظة أمنية مستقبلية حول store_snapshots:
-- عند تفعيل Supabase Auth داخل تطبيق الهاتف مستقبلاً، يُنصح بتقييد سياسات RLS
-- على public.store_snapshots للمستخدمين المسجلين فقط (to authenticated)،
-- لأن الموقع يقرأ الكتالوج عبر get_public_catalog ويكتب عبر submit_web_order فقط.
-- ============================================================================
