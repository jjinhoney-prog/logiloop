import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
const mock = 'http://127.0.0.1:3303';
test('question approval → private partner answer → moderation, privacy and withdrawal', async ({ page, request }, info) => {
 test.setTimeout(120_000);
 await request.post(`${mock}/reset`);
 const ip = info.project.name === 'mobile' ? '127.0.80.2' : '127.0.80.1';
 await page.setExtraHTTPHeaders({ 'x-forwarded-for': ip });
 const email = 'private-shipper@example.test', phone = '01099998888';
 await page.goto('/community'); await expect(page.getByText('아직 등록된 질문이 없습니다')).toBeVisible();
 await page.goto('/community/ask');
 for (const [label, value] of [['제목', '냉장 보관 전환 질문'], ['내용', '계약 종료 전 보관 전환을 준비합니다.'], ['업종', '식품'], ['물량 구간', '월 100건'], ['답변 알림 이메일 (선택)', email]]) await page.getByLabel(label, { exact: true }).fill(value);
 await page.getByLabel('#냉동냉장', { exact: true }).check(); await page.getByLabel('원하는 답변자 (선택)').selectOption('냉동냉장 창고');
 await page.getByLabel('지역', { exact: true }).selectOption('김해'); await page.getByLabel('온도대', { exact: true }).selectOption('냉장');
 expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
 await page.getByLabel('내용', { exact: true }).fill(`연락 주세요 ${phone}`);
 await page.getByRole('button', { name: '질문 접수' }).click(); await expect(page.getByRole('status').filter({ hasText: '연락처는 적지 말아 주세요.' })).toBeVisible();
 await page.getByLabel('내용', { exact: true }).fill('계약 종료 전 보관 전환을 준비합니다.');
 await page.getByRole('button', { name: '질문 접수' }).click(); await expect(page.getByRole('status').filter({ hasText: '운영팀 확인 후 게시됩니다' })).toBeVisible();
 const mine = await page.getByLabel('내 질문 확인 주소', { exact: true }).inputValue();
 const mineToken = new URL(mine).hash.slice(1);
 const mineResponse = await request.get('/community/mine');
 expect(mineResponse.headers()['referrer-policy']).toBe('no-referrer');
 expect(await mineResponse.text()).toContain('noindex');
 const invalidMine = await request.post('/api/community/mine', { data: { token: 'b'.repeat(64) } });
 expect(invalidMine.status()).toBe(404); expect(await invalidMine.text()).not.toContain('냉장 보관 전환 질문');
 page.on('request', req => { expect(req.url()).not.toContain(mineToken); expect(req.headers().referer ?? '').not.toContain(mineToken); });
 await page.goto(mine); await expect(page.getByText('상태: 검토 중')).toBeVisible();
 const rows = await (await request.get(`${mock}/rest/v1/community_posts`)).json(); const id = rows[0].id;
 expect(rows[0].notification_email).toBe(email);
 expect(rows[0].access_hash).toBe(createHash('sha256').update(mineToken).digest('hex'));
 expect(JSON.stringify(rows)).not.toContain(mineToken);
 await page.goto('/community'); await expect(page.getByText('냉장 보관 전환 질문')).toHaveCount(0);
 expect((await request.get(`/community/${id}`)).status()).toBe(404);
 expect(await (await request.get('/sitemap.xml')).text()).not.toContain(id);
 expect((await request.get('/admin/community', { maxRedirects: 0 })).status()).toBe(307);
 await page.goto('/admin/login'); await page.getByLabel('비밀번호').fill('test-only-password'); await page.getByRole('button', { name: '로그인' }).click(); await expect(page).toHaveURL('/admin');
 await page.goto('/admin/community');
 await page.getByTestId(`post-${id}`).getByLabel('본문').fill('계약 종료 전 냉장 보관 전환을 준비합니다.');
 await page.getByTestId(`post-${id}`).getByRole('button', { name: '수정 후 승인' }).click(); await expect(page.getByTestId(`post-${id}`)).toContainText('published');
 await page.goto('/community/tag/'+encodeURIComponent('냉동냉장')); await expect(page.getByRole('link',{name:'냉장 보관 전환 질문'})).toBeVisible(); await expect(page.getByText('냉동냉장 창고 답변 원함')).toBeVisible();
 await page.getByRole('button',{name:'저장',exact:true}).click(); await page.goto('/community/saved'); await expect(page.getByRole('link',{name:'냉장 보관 전환 질문'})).toBeVisible(); await page.getByRole('button',{name:'저장 해제'}).click(); await expect(page.getByText('저장한 공개 질문·업체가 없습니다.')).toBeVisible();
 await page.goto('/community?region=부산'); await expect(page.getByText('냉장 보관 전환 질문')).toHaveCount(0);
 await page.goto('/community?region=김해&industry=식품&temperature=냉장'); await expect(page.getByRole('link', { name: '냉장 보관 전환 질문' })).toBeVisible();
 await page.goto(`/community/${id}`); await expect(page.getByRole('heading', { name: '답변 0건' })).toBeVisible();
 expect((await page.locator('script[type="application/ld+json"]').allTextContents()).join('')).not.toContain('QAPage');
 const token = 'c'.repeat(64), listingId = 'registered-partner-1';
 const profile = { company: '문답 테스트 물류사', name: '비공개 업체 담당자', phone: '01011112222', regions: [{ province: '경남', district: '김해' }], services: ['보관'], temperatures: ['냉장'], websiteUrl: '', documentUrl: '', disclosure: '업체명·서비스 공개 희망', note: '', centers: [] };
 const doc = { profile, stage: '등록 준비 완료', revision: 'test-revision', accessHash: createHash('sha256').update(token).digest('hex'), expiresAt: Date.now() + 86400000, approval: { listingId, revision: 'test-revision', at: new Date().toISOString() } };
 const registered = await (await request.post(`${mock}/rest/v1/inquiries`, { data: { kind: 'partnership', source: '3PL 간편 등록', note: 'LOGILOOP_PARTNER_V1\n' + JSON.stringify(doc), updated_at: new Date().toISOString() } })).json(); const inquiryId = registered[0].id;
 const answer = { id: inquiryId, token, post_id: id, content: '전환 일정과 냉장 입출고 조건을 먼저 확인해 주세요.' };
 expect((await request.post('/api/community/answer', { data: answer })).status()).toBe(400); // No public listing yet.
 await request.post(`${mock}/rest/v1/listings`, { data: { id: listingId, type: 'partner', name: profile.company, visibility: 'published', region: '경남', temperature: '냉장' } });
 expect((await request.post('/api/community/answer', { data: { ...answer, token: 'b'.repeat(64) } })).status()).toBe(400);
 const leaked: string[] = []; page.on('request', req => { if (req.url().includes(token) || (req.headers().referer ?? '').includes(token)) leaked.push(req.url()); });
 await page.goto(`/partnership/manage#${inquiryId}.${token}`);
 await page.getByRole('button', { name: '공개 질문 불러오기' }).click();
 await page.getByLabel('답변', { exact: true }).fill(answer.content); await page.getByRole('button', { name: '답변 접수', exact: true }).click();
 await expect(page.getByRole('status').filter({ hasText: '답변이 접수되었습니다' })).toBeVisible();
 expect(leaked).toEqual([]);
 await page.getByLabel('가능 시점',{exact:true}).fill('2027년 1월');
 await page.getByLabel('업체 소식 내용',{exact:true}).fill('냉장 200PLT 입고 가능합니다. 대표번호 051-123-4567');
 await page.getByRole('button',{name:'업체 소식 접수',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'업체 소식이 접수되었습니다'})).toBeVisible();
 await page.goto('/network');await expect(page.getByText(/최근 소식: 냉장 200PLT/)).toHaveCount(0);
 await page.goto('/admin/community');const newsRow=page.locator('[data-testid^="news-"]');await newsRow.getByRole('button',{name:'수정 후 승인'}).click();await expect(newsRow).toContainText('published');
 const roomInput=page.getByLabel('강서/신항 오픈채팅 URL');await roomInput.fill('https://open.kakao.com/o/test-room');await roomInput.locator('..').getByRole('button',{name:'카톡방 저장'}).click();await expect(page.getByRole('status').filter({hasText:'저장되었습니다.'})).toBeVisible();
 for(const path of ['/community?tab=news','/network',`/partners/${listingId}`]){await page.goto(path);await expect(page.getByText(/냉장 200PLT 입고 가능합니다/)).toBeVisible();}
 for(const path of ['/community','/network']){await page.goto(path);await expect(page.getByRole('link',{name:'강서/신항 물류 카톡방 참여'})).toHaveAttribute('href','https://open.kakao.com/o/test-room');}
 await page.getByRole('button',{name:'저장',exact:true}).click();await page.goto('/community/saved');await expect(page.getByRole('link',{name:profile.company,exact:true})).toBeVisible();

 await page.goto(`/community/${id}`); await expect(page.getByText(answer.content)).toHaveCount(0);
 await page.goto('/admin/community'); const answerRow = page.locator('[data-testid^="answer-"]'); await answerRow.getByRole('button', { name: '수정 후 승인' }).click(); await expect(answerRow).toContainText('published');
 await page.goto(`/community/${id}`); await expect(page.getByRole('heading', { name: '답변 1건' })).toBeVisible(); await expect(page.getByText(answer.content)).toBeVisible();
 await page.goto(mine); await expect(page.getByText('상태: 게시됨')).toBeVisible(); await expect(page.getByText(answer.content)).toBeVisible();
 await page.goto(`/community/${id}`);
 const schema = await page.locator('script[type="application/ld+json"]').allTextContents(); expect(schema.join('')).toContain('QAPage');
 expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
 await page.getByRole('link', { name: '이 업체에 견적 요청' }).click(); await expect(page).toHaveURL(/source=community/);
 await expect(page.getByText(/검토 희망 업체: 문답 테스트 물류사/)).toBeVisible();
 await expect(page.getByRole('checkbox', { name: '경남', exact: true })).toBeChecked();
 await expect(page.getByRole('checkbox', { name: '냉장', exact: true })).toBeChecked();
 await expect(page.getByLabel('희망 상세 지역 · 선택')).toHaveValue('김해');
 await expect(page.getByLabel('추가 요청 · 선택')).toHaveValue(`물류 문답 답변에서 옴: 문답 테스트 물류사·질문 ${id}`);
 const compoundUrl = new URL(page.url()); compoundUrl.searchParams.set('temperature', '복수 온도대 · 별도 확인');
 await page.goto(compoundUrl.toString()); await expect(page.getByRole('checkbox', { name: '복수 온도대 · 별도 확인', exact: true })).toBeChecked();
 await page.goto(`/partners/${listingId}`); await expect(page.getByRole('heading', { name: '답변 1건' })).toBeVisible();
 for (const path of ['/community', `/community/${id}`, `/partners/${listingId}`, '/sitemap.xml']) {
  const html = await (await request.get(path)).text(); for (const secret of [email, phone, 'notification_email', token, doc.accessHash]) expect(html).not.toContain(secret);
 }
 doc.expiresAt = Date.now() - 1; await request.patch(`${mock}/rest/v1/inquiries?id=eq.${inquiryId}`, { data: { note: 'LOGILOOP_PARTNER_V1\n' + JSON.stringify(doc) } });
 expect((await request.post('/api/community/answer', { data: answer })).status()).toBe(400);
 await page.goto('/admin/community'); await page.locator('[data-testid^="answer-"]').getByRole('button', { name: '반려' }).click(); await expect(page.locator('[data-testid^="answer-"]')).toContainText('rejected');
 await page.goto(`/community/${id}`); await expect(page.getByRole('heading', { name: '답변 0건' })).toBeVisible();
 await page.goto('/admin/community'); await page.getByTestId(`post-${id}`).getByRole('button', { name: '내리기' }).click(); await expect(page.getByTestId(`post-${id}`)).toContainText('archived');
 for (const state of ['archived', 'rejected']) {
  if (state === 'rejected') { await page.getByTestId(`post-${id}`).getByRole('button', { name: '반려' }).click(); await expect(page.getByTestId(`post-${id}`)).toContainText('rejected'); }
  expect((await request.get(`/community/${id}`)).status()).toBe(404); expect(await (await request.get('/community')).text()).not.toContain('냉장 보관 전환 질문'); expect(await (await request.get('/sitemap.xml')).text()).not.toContain(id);
 }
});

test('operator question remains pending until moderated and identifies its author', async ({ page, request }, info) => {
 await request.post(`${mock}/reset`);
 await page.setExtraHTTPHeaders({ 'x-forwarded-for': info.project.name === 'mobile' ? '127.0.81.2' : '127.0.81.1' });
 await page.goto('/admin/login'); await page.getByLabel('비밀번호').fill('test-only-password'); await page.getByRole('button', { name: '로그인' }).click(); await expect(page).toHaveURL('/admin');
 await page.getByRole('link', { name: '물류 문답 관리' }).click(); await page.getByText('운영팀 질문 작성', { exact: true }).click();
 const form = page.locator('details').filter({ hasText: '운영팀 질문 작성' });
 for (const [label, value] of [['제목', '운영팀 상담 질문'], ['내용', '계약 만료 전 무엇을 준비하나요?'], ['업종', '제조업'], ['물량 구간', '미정']]) await form.getByLabel(label, { exact: true }).fill(value);
 await form.getByRole('button', { name: '질문 접수' }).click(); await expect(page.locator('[data-testid^="post-"]')).toContainText('pending');
 const [row] = await (await request.get(`${mock}/rest/v1/community_posts`)).json(); expect(row.author).toBe('operator');
 expect((await request.get(`/community/${row.id}`)).status()).toBe(404);
 await page.locator('[data-testid^="post-"]').getByRole('button', { name: '수정 후 승인' }).click(); await expect(page.locator('[data-testid^="post-"]')).toContainText('published');
 await page.goto(`/community/${row.id}`); await expect(page.getByText('로지루프 운영팀이 상담에서 자주 받은 질문')).toBeVisible();
});
