-- 교사 역할 의견 반영: 뺀 글 되살리기, 못 본 글이 있으면 배달 멈춤, 선생님 열쇠, 열어 본 표시, 잠금 늘리기
alter table public.letter_note add column hidden_at timestamptz;
alter table public.letter_seat add column opened_at timestamptz, add column locks int not null default 0;
alter table public.letter_class add column host_key uuid not null default gen_random_uuid();

create or replace function public.letter_bad(p text) returns boolean language sql immutable set search_path = '' as $$
  select p ~* '(시발|씨발|씨팔|병신|븅신|개새끼|지랄|좆|섹스|존나|느금|엠창|찐따|씹|자살|꺼져|ㅅㅂ|ㅂㅅ|fuck|shit|bitch)'
    or regexp_replace(p, '[0-9.,_~!@^*-]', '', 'g') ~* '(시발|씨발|병신|개새끼|지랄|좆)' or p ~ '[0-9]([ .-]?[0-9]){6,}' or p ~* '(https?:|www\.)' $$;

-- 비밀번호 또는 한 번 들어온 뒤 받은 열쇠로 확인한다. 열쇠는 남이 비밀번호를 틀려 잠가도 쓸 수 있다.
create or replace function public.letter_teacher(p_code text, p_pass text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.letter_class; begin
  delete from public.letter_class where expires_at < now();
  select * into c from public.letter_class where code = upper(trim(p_code)) for update;
  if c.id is null then return null; end if;
  if p_pass = c.host_key::text then return c.id; end if;
  if c.locked_until > now() then return null; end if;
  if c.pass = extensions.crypt(coalesce(p_pass, ''), c.pass) then
    if c.fails > 0 then update public.letter_class set fails = 0 where id = c.id; end if; return c.id; end if;
  update public.letter_class set fails = case when c.fails >= 9 then 0 else c.fails + 1 end, locked_until = case when c.fails >= 9 then now() + interval '10 minutes' end where id = c.id;
  return null; end $$;

create or replace function public.letter_student(p_code text, p_no int, p_pin text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.letter_class; s public.letter_seat; begin
  delete from public.letter_class where expires_at < now();
  select * into c from public.letter_class where code = upper(trim(p_code));
  if c.id is null then return jsonb_build_object('error', 'code'); end if;
  if p_no is null or p_no < 1 or p_no > c.students then return jsonb_build_object('error', 'no', 'max', c.students); end if;
  select * into s from public.letter_seat where class_id = c.id and no = p_no for update;
  if s.locked_until > now() then return jsonb_build_object('error', 'lock'); end if;
  if s.pin is distinct from p_pin then
    update public.letter_seat set fails = case when s.fails >= 7 then 0 else s.fails + 1 end, locks = s.locks + case when s.fails >= 7 then 1 else 0 end,
      locked_until = case when s.fails >= 7 then now() + least(5 * power(2, least(s.locks, 6)), 60) * interval '1 minute' end where class_id = c.id and no = p_no;
    return jsonb_build_object('error', 'wrong'); end if;
  if s.fails > 0 or s.seen_at is null then update public.letter_seat set fails = 0, seen_at = coalesce(seen_at, now()) where class_id = c.id and no = p_no; end if;
  return jsonb_build_object('id', c.id, 'students', c.students, 'delivered', c.delivered_at is not null); end $$;

create or replace function public.letter_host(p_code text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := public.letter_teacher(p_code, p_pass); begin
  if i is null then return jsonb_build_object('error', case when exists (select 1 from public.letter_class where code = upper(trim(p_code)) and locked_until > now()) then 'tlock' else 'teacher' end); end if;
  return (select jsonb_build_object('code', c.code, 'key', c.host_key, 'students', c.students, 'delivered', c.delivered_at is not null, 'expires', c.expires_at,
    'seats', coalesce((select jsonb_agg(jsonb_build_object('no', no, 'pin', pin, 'in', seen_at is not null, 'open', opened_at is not null) order by no) from public.letter_seat where class_id = i), '[]'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'from', from_no, 'to', to_no, 'body', body, 'hid', hidden_at is not null) order by id) from public.letter_note where class_id = i), '[]'))
    from public.letter_class c where c.id = i); end $$;

create or replace function public.letter_host_do(p_code text, p_pass text, p_act text, p_n bigint default null, p_body text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := public.letter_teacher(p_code, p_pass); t text := regexp_replace(trim(coalesce(p_body, '')), '\s+', ' ', 'g'); begin
  if i is null then return jsonb_build_object('error', 'teacher'); end if;
  if p_act = 'delete' then
    if exists (select 1 from public.letter_class where id = i and delivered_at is not null) and not exists (select 1 from public.letter_note a join public.letter_note b on b.class_id = a.class_id and b.to_no = a.to_no and b.id <> a.id and b.hidden_at is null where a.class_id = i and a.id = p_n) then return jsonb_build_object('error', 'last'); end if;
    update public.letter_note set hidden_at = now() where class_id = i and id = p_n;
  elsif p_act = 'restore' then update public.letter_note set hidden_at = null where class_id = i and id = p_n;
  elsif p_act = 'reset' then update public.letter_seat set pin = public.letter_pin(), fails = 0, locks = 0, locked_until = null where class_id = i and no = p_n;
  elsif p_act = 'deliver' then
    -- p_n: 선생님 화면에 보이던 마지막 글. 그 뒤에 온 글이 있으면 멈춘다. 반 줄을 잠가 두어 그 사이 새 글이 끼어들지 못한다.
    if exists (select 1 from public.letter_note where class_id = i and id > coalesce(p_n, 0)) then return jsonb_build_object('error', 'newer'); end if;
    if exists (select 1 from public.letter_seat s where s.class_id = i and not exists (select 1 from public.letter_note n where n.class_id = i and n.to_no = s.no and n.hidden_at is null)) then return jsonb_build_object('error', 'empty'); end if;
    update public.letter_class set delivered_at = now() where id = i;
  elsif p_act = 'undeliver' then update public.letter_class set delivered_at = null where id = i;
  elsif p_act = 'wipe' then delete from public.letter_class where id = i;
  elsif p_act = 'say' then
    if char_length(t) not between 1 and 40 then return jsonb_build_object('error', 'body'); end if;
    if (select count(*) from public.letter_note where class_id = i and from_no = 0) >= 400 then return jsonb_build_object('error', 'many'); end if;
    insert into public.letter_note(class_id, from_no, to_no, body) select i, 0, g, t from public.letter_class c, generate_series(1, c.students) g where c.id = i and (p_n = 0 or g = p_n);
  else return jsonb_build_object('error', 'act'); end if;
  return jsonb_build_object('ok', true); end $$;

create or replace function public.letter_send(p_code text, p_no int, p_pin text, p_to int, p_body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.letter_student(p_code, p_no, p_pin); i uuid := (r->>'id')::uuid; t text := regexp_replace(trim(coalesce(p_body, '')), '\s+', ' ', 'g'); n bigint; begin
  if i is null then return r; end if;
  if (select delivered_at is not null from public.letter_class where id = i for share) then return jsonb_build_object('error', 'closed'); end if;
  if p_to is null or p_to = p_no or p_to not between 1 and (r->>'students')::int then return jsonb_build_object('error', 'to'); end if;
  if char_length(t) not between 2 and 40 then return jsonb_build_object('error', 'body'); end if;
  if t !~ '[가-힣a-zA-Z].*[가-힣a-zA-Z]' then return jsonb_build_object('error', 'thin'); end if;
  if exists (select 1 from public.letter_note where class_id = i and from_no = p_no and to_no = p_to and body = t) then return jsonb_build_object('error', 'same'); end if;
  if public.letter_bad(t) then return jsonb_build_object('error', 'bad'); end if;
  if (select count(*) from public.letter_note where class_id = i and from_no = p_no and to_no = p_to) >= 3 then return jsonb_build_object('error', 'many'); end if;
  insert into public.letter_note(class_id, from_no, to_no, body) values (i, p_no, p_to, t) returning id into n;
  return jsonb_build_object('ok', true, 'id', n); end $$;

create or replace function public.letter_mine(p_code text, p_no int, p_pin text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.letter_student(p_code, p_no, p_pin); i uuid := (r->>'id')::uuid; begin
  if i is null then return r; end if;
  if not (r->>'delivered')::boolean then return jsonb_build_object('error', 'wait'); end if;
  update public.letter_seat set opened_at = now() where class_id = i and no = p_no and opened_at is null;
  return jsonb_build_object('notes', coalesce((select jsonb_agg(jsonb_build_object('t', body, 'teacher', from_no = 0) order by id) from public.letter_note where class_id = i and to_no = p_no and hidden_at is null), '[]')); end $$;

revoke execute on function public.letter_bad(text), public.letter_pin(), public.letter_teacher(text, text), public.letter_student(text, int, text) from public, anon, authenticated;
