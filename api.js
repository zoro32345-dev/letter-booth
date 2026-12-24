// 친구 한마디 저장소와 주고받기. 보내는 것은 반 코드, 번호, 비밀번호, 글뿐이다. 사진은 보내지 않는다.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const URL_ = local ? '/rpc/letter_' : 'https://ivjmjpzboaaarexyagqq.supabase.co/rest/v1/rpc/letter_', KEY = 'sb_publishable_NH22bff3Z1Rx3a5GnclU3g_ouJt69i-';
export async function api(fn, body) {
  try { const r = await fetch(URL_ + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) }); return r.ok ? await r.json() : { error: 'net' }; }
  catch { return { error: 'net' }; }
}
export const WHY = { code: '반 코드를 다시 확인해 주세요.', no: '번호를 다시 확인해 주세요.', pin: '비밀번호는 숫자 4개예요.', wrong: '비밀번호가 달라요. 잊었으면 선생님께 말해 주세요.', lock: '여러 번 틀려서 5분 동안 잠겼어요. 선생님께 말해 주세요.', body: '2글자부터 40글자까지 쓸 수 있어요.', bad: '보낼 수 없는 말이 들어 있어요. 고운 말로 바꿔 주세요.', many: '한 친구에게는 3번까지 쓸 수 있어요.', closed: '선생님이 벌써 배달했어요. 이제는 쓸 수 없어요.', wait: '아직 배달 전이에요. 선생님이 배달하면 열려요.', teacher: '코드나 비밀번호가 달라요. 10번 틀리면 10분 동안 잠겨요.', pass: '비밀번호는 6글자 이상으로 해 주세요.', students: '학생 수는 2명부터 40명까지예요.', busy: '지금 만드는 반이 많아요. 조금 뒤에 다시 해 주세요.', net: '인터넷 연결을 확인하고 다시 눌러 주세요.', to: '받는 친구를 다시 골라 주세요.' };
export const why = r => WHY[r.error] || '잠시 뒤에 다시 해 주세요.';
export const box = { get: k => { try { return JSON.parse(sessionStorage.getItem('letter-' + k)); } catch { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem('letter-' + k, JSON.stringify(v)) : sessionStorage.removeItem('letter-' + k); } catch {} } };
export const ASK = { '고마웠던 일': ['이 친구에게 고마웠던 일은 뭐예요?', '~해 줘서 고마웠어'], '웃겼던 일': ['같이 웃었던 순간이 있나요?', '~할 때 진짜 웃겼어'], '잘하는 것': ['이 친구가 잘하는 건 뭐예요?', '너는 ~를 정말 잘해'], '새 학년 응원': ['새 학년이 되는 친구에게 응원 한마디!', '새 학년에도 ~하자'] };
