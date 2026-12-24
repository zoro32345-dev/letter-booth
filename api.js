// 친구 한마디 저장소와 주고받기. 보내는 것은 반 코드, 번호, 비밀번호, 글뿐이다. 사진은 보내지 않는다.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const URL_ = local ? '/rpc/letter_' : 'https://ivjmjpzboaaarexyagqq.supabase.co/rest/v1/rpc/letter_', KEY = 'sb_publishable_NH22bff3Z1Rx3a5GnclU3g_ouJt69i-';
export async function api(fn, body) {
  try { const r = await fetch(URL_ + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) }); return r.ok ? await r.json() : { error: 'net' }; }
  catch { return { error: 'net' }; }
}
export const WHY = { code: '반 코드가 달라요. 번호표를 다시 보세요.', wrong: '비밀 숫자가 달라요. 번호표를 다시 보세요.', lock: '여러 번 틀려서 5분 동안 쉬어요. 선생님을 불러요.', body: '2글자부터 40글자까지 쓸 수 있어요.', thin: '조금만 더 써 볼까요? 왜 좋았는지 한마디면 돼요.', same: '똑같은 말은 벌써 넣었어요. 다른 말도 써 볼까요?', bad: '보낼 수 없는 말이 들어 있어요. 고운 말로 바꿔 주세요.', many: '한 친구에게는 3번까지 쓸 수 있어요.', closed: '선생님이 벌써 배달했어요. 이제는 쓸 수 없어요.', wait: '아직 배달 전이에요. 선생님이 배달하면 열려요.', newer: '방금 새 글이 왔어요. 읽어 보고 다시 배달해 주세요.', last: '이 글을 빼면 이 친구는 0개가 돼요. 선생님 한마디를 먼저 넣어 주세요.', tlock: '여러 번 틀려서 10분 동안 잠겼어요. 조금 뒤에 다시 해 주세요.', empty: '하나도 못 받은 친구가 있어요. 새로 고침을 눌러 확인해 주세요.', teacher: '반 코드나 선생님 비밀번호가 달라요. 지웠거나 기한이 지난 반일 수도 있어요.', pass: '비밀번호는 6글자 이상으로 해 주세요.', students: '학생 수는 2명부터 40명까지예요.', busy: '지금 만드는 반이 많아요. 조금 뒤에 다시 해 주세요.', net: '인터넷 연결을 확인하고 다시 눌러 주세요.', to: '받는 친구를 다시 골라 주세요.' };
export const why = r => r.error === 'no' ? `번호는 1번부터 ${r.max ?? 40}번까지예요.` : WHY[r.error] || '잠시 뒤에 다시 해 주세요.';
export const box = { get: k => { try { return JSON.parse(sessionStorage.getItem('letter-' + k)); } catch { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem('letter-' + k, JSON.stringify(v)) : sessionStorage.removeItem('letter-' + k); } catch {} } };
// bad: 막는 말(저장소 규칙과 같다). rude: 아이에게 되묻는 말. look: 선생님이 먼저 보면 좋은 말(넓게 잡는다)
const B1 = /시발|씨발|씨팔|병신|븅신|개새끼|지랄|좆|섹스|존나|느금|엠창|찐따|씹|자살|꺼져|ㅅㅂ|ㅂㅅ|fuck|shit|bitch/i, B2 = /시발|씨발|병신|개새끼|지랄|좆/;
export const bad = t => B1.test(t) || B2.test(t.replace(/[0-9.,_~!@^*-]/g, '')) || /[0-9]([ .-]?[0-9]){6,}/.test(t) || /https?:|www\./i.test(t);
export const rude = t => bad(t) || /바보|멍청|못생|못난|돼지(?!갈비|고기|국밥|저금)|뚱뚱|뚱땡|냄새 ?나|더러[워운]|꼴찌|왕따|(?<!헤어지기 )싫어(?!하)|싫다|짜증 ?나|재수 ?없|저리 ?가|죽어라|미친|또라이|찌질|한심|노답|극혐|안 ?놀아|놀지 ?마|끼리만|꼴보기|관종|나대|못하지만|척 ?좀|왜 ?(학교|있어)|진따|새끼(?!손)/.test(t);
export const look = t => rude(t) || /싫|못하|못해|울보|울어|안 ?친|비밀|각오|이혼|사라지|좋아한대|사귀|때리|때려|엄마|아빠|카톡|아이디|인스타|공일공|전화|[0-9]+ ?번/.test(t);
export const ASK = { '고마웠던 일': ['도와줘서 고마웠어', '먼저 말 걸어 줘서 고마워', '준비물 빌려줘서 고마웠어'], '즐거웠던 일': ['같이 놀아서 즐거웠어', '너 덕분에 많이 웃었어', '모둠 활동 같이 해서 좋았어'], '잘하는 것': ['너는 끝까지 열심히 해', '너는 친구 말을 잘 들어 줘', '발표하는 모습이 멋있었어'], '아직 잘 모르는 친구': ['내년엔 더 많이 이야기하자', '새 학년에도 만나면 인사하자', '건강하고 즐거운 방학 보내'] };
