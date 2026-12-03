-- ═══════════════════════════════════════════════════════════════
-- قاعدة بيانات تطبيق الصيانة — المرحلة الأولى
-- كل تغيير على البلاغات يتم عبر دوال الخادم (RPC) حتى تبقى الأرقام والحالات والسجل صحيحة
-- ═══════════════════════════════════════════════════════════════


-- ───────────── الجداول ─────────────

create table public.company_settings (
  id int primary key default 1 check (id = 1),
  name_ar text not null default 'شركة رازا المحدودة',
  name_en text not null default 'RAZA CO. LTD',
  tagline text not null default 'خدمات الصيانة والتشغيل',
  cr_number text not null default '7011126112',
  vat_number text not null default '',
  address text not null default 'المدينة المنورة',
  phone text not null default '',
  hq_lat double precision,
  hq_lng double precision,
  logo_url text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.company_settings (id) values (1) on conflict do nothing;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  emp_id text not null unique,
  name text not null,
  phone text not null default '',
  role text not null check (role in ('technician', 'supervisor', 'admin')),
  specialties text[] not null default '{}',
  active boolean not null default true,
  availability text not null default 'off' check (availability in ('available', 'busy', 'off')),
  rating numeric,
  fcm_tokens text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  phone text primary key,
  user_id uuid unique references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 2 and 100),
  type text not null default 'individual' check (type in ('individual', 'company')),
  vat_number text not null default '',
  addresses jsonb not null default '[]',
  fcm_tokens text[] not null default '{}',
  source text not null default 'app' check (source in ('app', 'phone')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  category text not null check (category in ('ac', 'electric', 'plumbing', 'other')),
  price numeric(10, 2) not null default 0 check (price >= 0),
  unit text not null default 'خدمة',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  seq int not null,
  source text not null check (source in ('app', 'phone')),
  category text not null check (category in ('ac', 'electric', 'plumbing', 'other')),
  description text not null,
  priority text not null default 'normal' check (priority in ('normal', 'urgent')),
  preferred_time text not null default 'asap',
  location jsonb not null default '{}',
  photos jsonb not null default '[]',
  customer_phone text not null references public.customers (phone) on update cascade,
  customer_name text not null,
  status text not null default 'pending_dispatch',
  technician_id uuid references public.profiles (id),
  technician_name text,
  technician_phone text,
  supervisor_id uuid references public.profiles (id),
  supervisor_name text,
  accept_deadline timestamptz,
  accepted_at timestamptz,
  notify_customer boolean not null default true,
  decline_history jsonb not null default '[]',
  timeline jsonb not null default '[]',
  notified_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index work_orders_customer_idx on public.work_orders (customer_phone, created_at desc);
create index work_orders_tech_idx on public.work_orders (technician_id, updated_at desc);
create index work_orders_created_idx on public.work_orders (created_at desc);

create table public.counters (
  name text primary key,
  year int not null,
  seq int not null
);

-- ───────────── أدوات الصلاحيات ─────────────

-- دور المستخدم الحالي: من جدول الموظفين، وإلا فهو عميل
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid() and active),
    case when auth.uid() is null then 'anon' else 'customer' end
  );
$$;

-- جوال العميل الحالي بصيغة +9665XXXXXXXX
create or replace function public.my_phone()
returns text language sql stable as $$
  select case
    when coalesce(auth.jwt() ->> 'phone', '') = '' then null
    else '+' || ltrim(auth.jwt() ->> 'phone', '+')
  end;
$$;

create or replace function public.is_staff()
returns boolean language sql stable as $$
  select public.my_role() in ('technician', 'supervisor', 'admin');
$$;

-- يحول أي صيغة رقم سعودي إلى +9665XXXXXXXX
create or replace function public.norm_phone(p text)
returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
begin
  d := regexp_replace(d, '^(00966|966|0)', '');
  if d !~ '^5[0-9]{8}$' then
    raise exception 'رقم الجوال غير صحيح، مثال: 0512345678';
  end if;
  return '+966' || d;
end;
$$;

create or replace function public.tl_event(p_type text, p_by uuid, p_name text, p_note text default '')
returns jsonb language sql stable as $$
  select jsonb_build_object('type', p_type, 'at', now(), 'by', p_by, 'byName', coalesce(p_name, ''), 'note', coalesce(p_note, ''));
$$;

-- ───────────── قواعد الحماية ─────────────

alter table public.company_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.services enable row level security;
alter table public.work_orders enable row level security;
alter table public.counters enable row level security;

-- صلاحيات الوصول للجداول (القيود الفعلية في السياسات أدناه)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.company_settings to anon, authenticated;
grant update on public.company_settings to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.customers to authenticated;
grant select, insert, update, delete on public.services to authenticated;
grant select on public.work_orders to authenticated;

create policy settings_read on public.company_settings for select using (true);
create policy settings_admin on public.company_settings for update
  using ((select public.my_role()) = 'admin') with check ((select public.my_role()) = 'admin');

create policy profiles_read on public.profiles for select
  using ((select public.is_staff()) or id = auth.uid());

create policy customers_read on public.customers for select
  using (phone = (select public.my_phone()) or (select public.is_staff()));
create policy customers_insert_self on public.customers for insert
  with check (phone = (select public.my_phone()) and (select public.my_role()) = 'customer' and source = 'app' and user_id = auth.uid());
create policy customers_update_self on public.customers for update
  using (phone = (select public.my_phone())) with check (phone = (select public.my_phone()));
create policy customers_update_staff on public.customers for update
  using ((select public.my_role()) in ('supervisor', 'admin'));

create policy services_read on public.services for select using (auth.uid() is not null);
create policy services_admin on public.services for all
  using ((select public.my_role()) = 'admin') with check ((select public.my_role()) = 'admin');

create policy orders_read on public.work_orders for select using (
  (select public.my_role()) in ('supervisor', 'admin')
  or ((select public.my_role()) = 'technician' and technician_id = auth.uid())
  or ((select public.my_role()) = 'customer' and customer_phone = (select public.my_phone()))
);

-- ───────────── دوال البلاغات ─────────────

-- تقديم بلاغ: من العميل، أو من المشرف كبلاغ هاتفي
create or replace function public.submit_report(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role text := public.my_role();
  v_phone text;
  v_name text;
  v_actor text;
  v_source text;
  v_year int := extract(year from (now() at time zone 'Asia/Riyadh'))::int;
  v_seq int;
  v_number text;
  v_id uuid;
  v_desc text := btrim(coalesce(p ->> 'description', ''));
  v_loc text := btrim(coalesce(p #>> '{location,text}', ''));
  v_photos jsonb := '[]';
begin
  if coalesce(p ->> 'category', '') not in ('ac', 'electric', 'plumbing', 'other') then
    raise exception 'اختر نوع الخدمة';
  end if;
  if char_length(v_desc) < 3 or char_length(v_desc) > 1000 then
    raise exception 'اكتب وصفًا مختصرًا للمشكلة';
  end if;
  if v_loc = '' or char_length(v_loc) > 300 then
    raise exception 'حدّد موقع الخدمة أو اكتب العنوان';
  end if;
  select coalesce(jsonb_agg(e), '[]') into v_photos
  from (
    select jsonb_build_object('url', e ->> 'url', 'path', e ->> 'path') as e
    from jsonb_array_elements(coalesce(p -> 'photos', '[]')) e
    where e ->> 'path' like auth.uid()::text || '/%'
    limit 6
  ) x;

  if v_role = 'customer' then
    v_phone := public.my_phone();
    if v_phone is null then raise exception 'سجّل الدخول برقم الجوال'; end if;
    select name into v_name from public.customers where phone = v_phone;
    if v_name is null then
      v_name := coalesce(nullif(btrim(p ->> 'customerName'), ''), 'عميل');
      insert into public.customers (phone, user_id, name, source) values (v_phone, auth.uid(), v_name, 'app')
      on conflict (phone) do update set user_id = excluded.user_id;
    end if;
    v_actor := v_name;
    v_source := 'app';
  elsif v_role in ('supervisor', 'admin') then
    v_phone := public.norm_phone(p #>> '{customer,phone}');
    v_name := btrim(coalesce(p #>> '{customer,name}', ''));
    if char_length(v_name) < 2 then raise exception 'أدخل اسم العميل'; end if;
    insert into public.customers (phone, name, source) values (v_phone, v_name, 'phone')
    on conflict (phone) do update set name = excluded.name, updated_at = now();
    select name into v_actor from public.profiles where id = auth.uid();
    v_source := 'phone';
  else
    raise exception 'ليست لديك صلاحية لتقديم بلاغ';
  end if;

  insert into public.counters as c (name, year, seq) values ('work_orders', v_year, 1)
  on conflict (name) do update
    set seq = case when c.year = excluded.year then c.seq + 1 else 1 end, year = excluded.year
  returning seq into v_seq;
  v_number := 'WO-' || v_year || '-' || lpad(v_seq::text, 4, '0');

  insert into public.work_orders (
    number, seq, source, category, description, priority, preferred_time, location, photos,
    customer_phone, customer_name, timeline
  ) values (
    v_number, v_seq, v_source, p ->> 'category', v_desc,
    case when p ->> 'priority' = 'urgent' then 'urgent' else 'normal' end,
    case when p ->> 'preferredTime' in ('asap', 'today_evening', 'tomorrow_morning', 'tomorrow_evening') then p ->> 'preferredTime' else 'asap' end,
    jsonb_build_object('text', v_loc, 'lat', (p #>> '{location,lat}')::double precision, 'lng', (p #>> '{location,lng}')::double precision),
    v_photos, v_phone, v_name,
    jsonb_build_array(public.tl_event('created', auth.uid(), v_actor, case when v_source = 'phone' then 'بلاغ هاتفي' else 'من تطبيق العميل' end))
  ) returning id into v_id;

  return jsonb_build_object('id', v_id, 'number', v_number);
end;
$$;

-- توجيه البلاغ لفني (أو إعادة توجيهه) — للمشرف والإدارة
create or replace function public.dispatch_order(p_order uuid, p_technician uuid, p_minutes int default 10, p_notify_customer boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.work_orders;
  t public.profiles;
  v_sup text;
  v_note text;
  v_min int := least(120, greatest(2, coalesce(p_minutes, 10)));
begin
  if public.my_role() not in ('supervisor', 'admin') then raise exception 'ليست لديك صلاحية لهذا الإجراء'; end if;
  select * into t from public.profiles where id = p_technician;
  if t.id is null or t.role <> 'technician' or not t.active then raise exception 'الفني غير متاح'; end if;
  select * into o from public.work_orders where id = p_order for update;
  if o.id is null then raise exception 'البلاغ غير موجود'; end if;
  if o.status not in ('pending_dispatch', 'awaiting_acceptance') then
    raise exception 'لا يمكن توجيه هذا البلاغ في حالته الحالية';
  end if;
  select name into v_sup from public.profiles where id = auth.uid();
  v_note := 'إلى ' || t.name;
  if o.status = 'awaiting_acceptance' then
    v_note := v_note || case when o.accept_deadline < now() then ' — بعد انتهاء مهلة الفني السابق' else ' — إعادة توجيه' end;
  end if;
  update public.work_orders set
    status = 'awaiting_acceptance',
    technician_id = t.id, technician_name = t.name, technician_phone = null,
    supervisor_id = auth.uid(), supervisor_name = v_sup,
    accept_deadline = now() + make_interval(mins => v_min),
    notify_customer = coalesce(p_notify_customer, true),
    timeline = timeline || jsonb_build_array(public.tl_event('dispatched', auth.uid(), v_sup, v_note)),
    updated_at = now()
  where id = p_order;
end;
$$;

-- رد الفني: قبول أو اعتذار. يرجع accepted أو declined أو expired
create or replace function public.respond_to_order(p_order uuid, p_accept boolean, p_reason text default '')
returns text language plpgsql security definer set search_path = public as $$
declare
  o public.work_orders;
  me public.profiles;
  v_reason text := left(btrim(coalesce(p_reason, '')), 200);
begin
  if public.my_role() <> 'technician' then raise exception 'ليست لديك صلاحية لهذا الإجراء'; end if;
  select * into me from public.profiles where id = auth.uid();
  select * into o from public.work_orders where id = p_order for update;
  if o.id is null or o.technician_id is distinct from auth.uid() then
    raise exception 'هذه المهمة ليست موجهة إليك';
  end if;
  if o.status <> 'awaiting_acceptance' then
    raise exception 'تم الرد على هذه المهمة مسبقًا أو أعاد المشرف توجيهها';
  end if;

  if o.accept_deadline < now() then
    update public.work_orders set
      status = 'pending_dispatch', technician_id = null, technician_name = null, technician_phone = null, accept_deadline = null,
      decline_history = decline_history || jsonb_build_array(jsonb_build_object('technicianId', me.id, 'name', me.name, 'reason', 'انتهت مهلة القبول', 'at', now())),
      timeline = timeline || jsonb_build_array(public.tl_event('expired', me.id, me.name)),
      updated_at = now()
    where id = p_order;
    return 'expired';
  end if;

  if p_accept then
    update public.work_orders set
      status = 'accepted', technician_phone = me.phone, accepted_at = now(),
      timeline = timeline || jsonb_build_array(public.tl_event('accepted', me.id, me.name)),
      updated_at = now()
    where id = p_order;
    update public.profiles set availability = 'busy', updated_at = now() where id = me.id;
    return 'accepted';
  end if;

  update public.work_orders set
    status = 'pending_dispatch', technician_id = null, technician_name = null, technician_phone = null, accept_deadline = null,
    decline_history = decline_history || jsonb_build_array(jsonb_build_object('technicianId', me.id, 'name', me.name, 'reason', coalesce(nullif(v_reason, ''), 'بدون سبب'), 'at', now())),
    timeline = timeline || jsonb_build_array(public.tl_event('declined', me.id, me.name, v_reason)),
    updated_at = now()
  where id = p_order;
  return 'declined';
end;
$$;

-- حالة الفني: متاح / غير متاح
create or replace function public.set_availability(p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_value not in ('available', 'busy', 'off') then raise exception 'قيمة غير صحيحة'; end if;
  update public.profiles set availability = p_value, updated_at = now() where id = auth.uid();
end;
$$;

-- تسجيل رمز الإشعارات للجهاز (أو إزالته عند الخروج)
create or replace function public.set_push_token(p_token text, p_add boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare v_phone text := public.my_phone();
begin
  if coalesce(p_token, '') = '' or auth.uid() is null then return; end if;
  if p_add then
    update public.profiles set fcm_tokens = array_append(array_remove(fcm_tokens, p_token), p_token) where id = auth.uid();
    if v_phone is not null then
      update public.customers set fcm_tokens = array_append(array_remove(fcm_tokens, p_token), p_token) where phone = v_phone;
    end if;
  else
    update public.profiles set fcm_tokens = array_remove(fcm_tokens, p_token) where id = auth.uid();
    if v_phone is not null then
      update public.customers set fcm_tokens = array_remove(fcm_tokens, p_token) where phone = v_phone;
    end if;
  end if;
end;
$$;

-- حذف حساب العميل (شرط Google Play). البلاغات والفواتير تبقى لأنها سجلات نظامية.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_phone text := public.my_phone();
begin
  if public.my_role() <> 'customer' then raise exception 'هذا الإجراء للعملاء فقط'; end if;
  if v_phone is not null then
    update public.customers set user_id = null, fcm_tokens = '{}', addresses = '[]', updated_at = now() where phone = v_phone;
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.submit_report(jsonb) from public, anon;
revoke all on function public.dispatch_order(uuid, uuid, int, boolean) from public, anon;
revoke all on function public.respond_to_order(uuid, boolean, text) from public, anon;
revoke all on function public.set_availability(text) from public, anon;
revoke all on function public.set_push_token(text, boolean) from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.submit_report(jsonb) to authenticated;
grant execute on function public.dispatch_order(uuid, uuid, int, boolean) to authenticated;
grant execute on function public.respond_to_order(uuid, boolean, text) to authenticated;
grant execute on function public.set_availability(text) to authenticated;
grant execute on function public.set_push_token(text, boolean) to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ───────────── التحديث اللحظي ─────────────

alter publication supabase_realtime add table public.work_orders, public.profiles, public.customers, public.company_settings;

-- ───────────── التخزين: صور البلاغات وشعار الشركة ─────────────

insert into storage.buckets (id, name, public) values ('uploads', 'uploads', true), ('company', 'company', true)
on conflict (id) do nothing;

create policy uploads_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy company_insert_admin on storage.objects for insert to authenticated
  with check (bucket_id = 'company' and public.my_role() = 'admin');
create policy company_update_admin on storage.objects for update to authenticated
  using (bucket_id = 'company' and public.my_role() = 'admin');

-- ───────────── الخدمات الأولية ─────────────

insert into public.services (name_ar, category, price, unit) values
  ('كشف وإصلاح مكيف', 'ac', 150, 'خدمة'),
  ('غسيل وتنظيف مكيف', 'ac', 75, 'وحدة'),
  ('تعبئة فريون R410A', 'ac', 90, 'كجم'),
  ('كشف كهربائي', 'electric', 100, 'خدمة'),
  ('استبدال قاطع كهربائي', 'electric', 80, 'قطعة'),
  ('كشف سباكة', 'plumbing', 100, 'خدمة'),
  ('إصلاح تسريب', 'plumbing', 120, 'خدمة'),
  ('زيارة صيانة عامة', 'other', 100, 'زيارة');
