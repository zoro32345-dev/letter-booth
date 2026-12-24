-- 글자 인생네컷: 친구 한마디 저장소. 번호와 글만 담고 21일 뒤 지운다.
create table public.letter_class(
  id uuid primary key default gen_random_uuid(), code text not null unique, pass text not null, students int not null check (students between 2 and 40),
  delivered_at timestamptz, fails int not null default 0, locked_until timestamptz, created_at timestamptz not null default now(), expires_at timestamptz not null default now() + interval '21 days');
-- 번호마다 선생님이 나눠 주는 비밀 숫자. 선생님 화면에서 다시 볼 수 있게 그대로 둔다(다른 곳과 상관없는 임시 숫자).
create table public.letter_seat(
  class_id uuid not null references public.letter_class(id) on delete cascade, no int not null check (no between 1 and 40), pin text not null,
  seen_at timestamptz, fails int not null default 0, locked_until timestamptz, primary key (class_id, no));
create table public.letter_note(
  id bigint generated always as identity primary key, class_id uuid not null references public.letter_class(id) on delete cascade,
  from_no int not null check (from_no between 0 and 40), to_no int not null check (to_no between 1 and 40), body text not null check (char_length(body) between 1 and 40),
  created_at timestamptz not null default now(), check (from_no <> to_no));
create index letter_note_to on public.letter_note(class_id, to_no);
create index letter_note_from on public.letter_note(class_id, from_no);
alter table public.letter_class enable row level security;
alter table public.letter_seat enable row level security;
alter table public.letter_note enable row level security;
revoke all on public.letter_class, public.letter_seat, public.letter_note from anon, authenticated;

create function public.letter_bad(p text) returns boolean language sql immutable set search_path = '' as $$
  select p ~* '(시발|씨발|씨팔|병신|븅신|개새끼|새끼(?!손)|지랄|좆|섹스|존나|느금|엠창|찐따|자살|꺼져|ㅅㅂ|ㅂㅅ|fuck|shit|bitch)' or p ~ '[0-9][0-9 -]{5,}[0-9]' or p ~* '(https?:|www\.)' $$;

-- 선생님 확인: 틀린 횟수를 남겨야 하므로 오류를 던지지 않고 null 을 준다
create function public.letter_teacher(p_code text, p_pass text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.letter_class; begin
  delete from public.letter_class where expires_at < now();
  select * into c from public.letter_class where code = upper(trim(p_code)) for update;
  if c.id is null or c.locked_until > now() then return null; end if;
  if c.pass = extensions.crypt(coalesce(p_pass, ''), c.pass) then
    if c.fails > 0 then update public.letter_class set fails = 0 where id = c.id; end if; return c.id; end if;
  update public.letter_class set fails = case when c.fails >= 9 then 0 else c.fails + 1 end, locked_until = case when c.fails >= 9 then now() + interval '10 minutes' end where id = c.id;
  return null; end $$;

create function public.letter_pin() returns text language sql volatile set search_path = '' as $$
  select lpad(((get_byte(b, 0) * 65536 + get_byte(b, 1) * 256 + get_byte(b, 2)) % 10000)::text, 4, '0') from extensions.gen_random_bytes(3) b $$;

create function public.letter_student(p_code text, p_no int, p_pin text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.letter_class; s public.letter_seat; begin
  delete from public.letter_class where expires_at < now();
  select * into c from public.letter_class where code = upper(trim(p_code));
  if c.id is null then return jsonb_build_object('error', 'code'); end if;
  if p_no is null or p_no < 1 or p_no > c.students then return jsonb_build_object('error', 'no', 'max', c.students); end if;
  select * into s from public.letter_seat where class_id = c.id and no = p_no for update;
  if s.locked_until > now() then return jsonb_build_object('error', 'lock'); end if;
  if s.pin is distinct from p_pin then
    update public.letter_seat set fails = case when s.fails >= 7 then 0 else s.fails + 1 end, locked_until = case when s.fails >= 7 then now() + interval '5 minutes' end where class_id = c.id and no = p_no;
    return jsonb_build_object('error', 'wrong'); end if;
  if s.fails > 0 or s.seen_at is null then update public.letter_seat set fails = 0, seen_at = coalesce(seen_at, now()) where class_id = c.id and no = p_no; end if;
  return jsonb_build_object('id', c.id, 'students', c.students, 'delivered', c.delivered_at is not null); end $$;

create function public.letter_make(p_students int, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v text; k text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; n uuid; begin
  delete from public.letter_class where expires_at < now();
  if p_students is null or p_students not between 2 and 40 then return jsonb_build_object('error', 'students'); end if;
  if p_pass is null or char_length(p_pass) not between 6 and 30 then return jsonb_build_object('error', 'pass'); end if;
  if (select count(*) from public.letter_class where created_at > now() - interval '1 hour') >= 300 then return jsonb_build_object('error', 'busy'); end if;
  loop b := extensions.gen_random_bytes(5); v := ''; for i in 0..4 loop v := v || substr(k, get_byte(b, i) % 31 + 1, 1); end loop;
    exit when not exists (select 1 from public.letter_class where code = v); end loop;
  insert into public.letter_class(code, pass, students) values (v, extensions.crypt(p_pass, extensions.gen_salt('bf', 8)), p_students) returning id into n;
  insert into public.letter_seat(class_id, no, pin) select n, g, public.letter_pin() from generate_series(1, p_students) g;
  return jsonb_build_object('code', v); end $$;

create function public.letter_host(p_code text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := public.letter_teacher(p_code, p_pass); begin
  if i is null then return jsonb_build_object('error', 'teacher'); end if;
  return (select jsonb_build_object('code', c.code, 'students', c.students, 'delivered', c.delivered_at is not null, 'expires', c.expires_at,
    'seats', coalesce((select jsonb_agg(jsonb_build_object('no', no, 'pin', pin, 'in', seen_at is not null) order by no) from public.letter_seat where class_id = i), '[]'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'from', from_no, 'to', to_no, 'body', body) order by id) from public.letter_note where class_id = i), '[]'))
    from public.letter_class c where c.id = i); end $$;

create function public.letter_host_do(p_code text, p_pass text, p_act text, p_n bigint default null, p_body text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := public.letter_teacher(p_code, p_pass); t text := regexp_replace(trim(coalesce(p_body, '')), '\s+', ' ', 'g'); begin
  if i is null then return jsonb_build_object('error', 'teacher'); end if;
  if p_act = 'delete' then delete from public.letter_note where class_id = i and id = p_n;
  elsif p_act = 'reset' then update public.letter_seat set pin = public.letter_pin(), fails = 0, locked_until = null where class_id = i and no = p_n;
  elsif p_act = 'deliver' then
    if exists (select 1 from public.letter_seat s where s.class_id = i and not exists (select 1 from public.letter_note n where n.class_id = i and n.to_no = s.no)) then return jsonb_build_object('error', 'empty'); end if;
    update public.letter_class set delivered_at = now() where id = i;
  elsif p_act = 'undeliver' then update public.letter_class set delivered_at = null where id = i;
  elsif p_act = 'wipe' then delete from public.letter_class where id = i;
  elsif p_act = 'say' then
    if char_length(t) not between 1 and 40 then return jsonb_build_object('error', 'body'); end if;
    if (select count(*) from public.letter_note where class_id = i and from_no = 0) >= 400 then return jsonb_build_object('error', 'many'); end if;
    insert into public.letter_note(class_id, from_no, to_no, body) select i, 0, g, t from public.letter_class c, generate_series(1, c.students) g where c.id = i and (p_n = 0 or g = p_n);
  else return jsonb_build_object('error', 'act'); end if;
  return jsonb_build_object('ok', true); end $$;

create function public.letter_enter(p_code text, p_no int, p_pin text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.letter_student(p_code, p_no, p_pin); i uuid := (r->>'id')::uuid; begin
  if i is null then return r; end if;
  return (r - 'id') || jsonb_build_object(
    'sent', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'to', to_no, 'body', body) order by id) from public.letter_note where class_id = i and from_no = p_no), '[]'),
    'todo', coalesce((select jsonb_agg(g order by n, h) from (select g, (select count(*) from public.letter_note where class_id = i and to_no = g) n, random() h from generate_series(1, (r->>'students')::int) g
      where g <> p_no and not exists (select 1 from public.letter_note where class_id = i and from_no = p_no and to_no = g)) q), '[]')); end $$;

create function public.letter_send(p_code text, p_no int, p_pin text, p_to int, p_body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.letter_student(p_code, p_no, p_pin); i uuid := (r->>'id')::uuid; t text := regexp_replace(trim(coalesce(p_body, '')), '\s+', ' ', 'g'); n bigint; begin
  if i is null then return r; end if;
  if (r->>'delivered')::boolean then return jsonb_build_object('error', 'closed'); end if;
  if p_to is null or p_to = p_no or p_to not between 1 and (r->>'students')::int then return jsonb_build_object('error', 'to'); end if;
  if char_length(t) not between 2 and 40 then return jsonb_build_object('error', 'body'); end if;
  if t !~ '[가-힣a-zA-Z].*[가-힣a-zA-Z]' then return jsonb_build_object('error', 'thin'); end if;
  if exists (select 1 from public.letter_note where class_id = i and from_no = p_no and to_no = p_to and body = t) then return jsonb_build_object('error', 'same'); end if;
  if public.letter_bad(t) then return jsonb_build_object('error', 'bad'); end if;
  if (select count(*) from public.letter_note where class_id = i and from_no = p_no and to_no = p_to) >= 3 then return jsonb_build_object('error', 'many'); end if;
  insert into public.letter_note(class_id, from_no, to_no, body) values (i, p_no, p_to, t) returning id into n;
  return jsonb_build_object('ok', true, 'id', n); end $$;

create function public.letter_unsend(p_code text, p_no int, p_pin text, p_id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.letter_student(p_code, p_no, p_pin); i uuid := (r->>'id')::uuid; begin
  if i is null then return r; end if;
  if (r->>'delivered')::boolean then return jsonb_build_object('error', 'closed'); end if;
  delete from public.letter_note where class_id = i and from_no = p_no and id = p_id; return jsonb_build_object('ok', true); end $$;

create function public.letter_mine(p_code text, p_no int, p_pin text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.letter_student(p_code, p_no, p_pin); i uuid := (r->>'id')::uuid; begin
  if i is null then return r; end if;
  if not (r->>'delivered')::boolean then return jsonb_build_object('error', 'wait'); end if;
  return jsonb_build_object('notes', coalesce((select jsonb_agg(jsonb_build_object('t', body, 'teacher', from_no = 0) order by id) from public.letter_note where class_id = i and to_no = p_no), '[]')); end $$;

revoke execute on function public.letter_bad(text), public.letter_pin(), public.letter_teacher(text, text), public.letter_student(text, int, text) from public, anon, authenticated;
