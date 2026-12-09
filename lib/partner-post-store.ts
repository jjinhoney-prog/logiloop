import 'server-only';
import { randomUUID } from 'node:crypto';
import { db, isDbConfigured } from './supabase';
import { answerAccess } from './community-store';
import { getPublicListings } from './listings';
import { isExampleListing } from './data';
import { communityRegionFilters, communityTemperatures, textField } from './community';
import { containsMobile, postKinds, validRoomUrl, visiblePartnerPost } from './community-phase2';
export interface PartnerPost { id: string; listing_id: string; kind: string; region: string; temperature: string; available_from: string; content: string; state: string; revision: string; published_at: string | null; expires_at: string | null }
export async function networkPartners() { return (await getPublicListings('partner')).filter(p => !isExampleListing(p)); }
export function normalizePartnerPost(input: Record<string, unknown>) {
 const content = textField(input.content,300), available_from = textField(input.available_from,80);
 if (containsMobile(content) || containsMobile(available_from)) throw new Error('개인 휴대전화(010)는 적지 말아 주세요.');
 const kind = String(input.kind), region = String(input.region), temperature = String(input.temperature);
 if (!postKinds.includes(kind) || !communityRegionFilters.includes(region) || !communityTemperatures.includes(temperature)) throw new Error('종류·권역·온도대를 확인하세요.');
 return { content, available_from, kind, region, temperature };
}
export async function createPartnerPost(input: Record<string, unknown>) {
 const access = await answerAccess(input.id,input.token);
 const { error } = await db().from('partner_posts').insert({ ...normalizePartnerPost(input), ...access, id: randomUUID(), revision: randomUUID(), state: 'pending' });
 if (error) throw new Error('소식을 저장하지 못했습니다.');
}
export async function partnerPostRows(): Promise<PartnerPost[]> {
 if (!isDbConfigured()) return [];
 const {data,error} = await db().from('partner_posts').select('id,listing_id,kind,region,temperature,available_from,content,state,revision,published_at,expires_at').order('created_at',{ascending:false});
 if (error) throw new Error('업체 소식을 불러오지 못했습니다.'); return data ?? [];
}
export async function publicPartnerPosts() {
 if (!isDbConfigured()) return [];
 const [{data,error}, partners] = await Promise.all([db().from('partner_posts').select('id,listing_id,kind,region,temperature,available_from,content,state,published_at,expires_at').eq('state','published').order('published_at',{ascending:false}), networkPartners()]);
 if(error) throw new Error('업체 소식을 불러오지 못했습니다.');
 const rows = (data ?? []) as PartnerPost[];
 return rows.filter(r => visiblePartnerPost(r) && partners.some(p => p.id === r.listing_id)).map(({id,listing_id,kind,region,temperature,available_from,content,published_at,expires_at}) => ({id,listing_id,kind,region,temperature,available_from,content,published_at,expires_at}));
}
export async function moderatePartnerPost(input: Record<string,unknown>) {
 const row = (await partnerPostRows()).find(p => p.id === input.id);
 if (!row || row.revision !== input.revision || !['published','rejected'].includes(String(input.state))) throw new Error('정보가 변경되었습니다. 새로고침하세요.');
 if (input.state === 'published' && !(await networkPartners()).some(p => p.id === row.listing_id)) throw new Error('공개 등록 업체만 승인할 수 있습니다.');
 const published_at = row.published_at ?? new Date().toISOString();
 const {data,error} = await db().from('partner_posts').update({ ...normalizePartnerPost(input), state: input.state, revision: randomUUID(), published_at: input.state === 'published' ? published_at : row.published_at, expires_at: input.state === 'published' ? new Date(Date.parse(published_at)+30*86400000).toISOString() : row.expires_at }).eq('id',row.id).eq('revision',input.revision).select('id');
 if(error || !data?.length) throw new Error('정보가 변경되었습니다. 새로고침하세요.');
}
export async function communityRooms(): Promise<{region:string;url:string}[]> {
 if (!isDbConfigured()) return [];
 const {data,error} = await db().from('community_rooms').select('region,url');
 if(error) throw new Error('카톡방을 불러오지 못했습니다.');
 return (data ?? []).filter(r => communityRegionFilters.includes(r.region) && validRoomUrl(r.url));
}
export async function saveRoom(input: Record<string,unknown>) {
 const region = String(input.region), url = String(input.url ?? '').trim();
 if (!communityRegionFilters.includes(region) || (url && !validRoomUrl(url))) throw new Error('https://open.kakao.com/ 주소를 입력하세요.');
 const result = url ? await db().from('community_rooms').upsert({region,url,updated_at:new Date().toISOString()},{onConflict:'region'}) : await db().from('community_rooms').delete().eq('region',region);
 if(result.error) throw new Error('카톡방을 저장하지 못했습니다.');
}
