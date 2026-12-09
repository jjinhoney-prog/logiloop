// Shared by the authenticated server action and the Node CLI; no server-only dependency.
import type { SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { normalizeInsight, hasRecentInsight } from './community-insights.ts';
export async function publishInsight(client: SupabaseClient, input: Record<string,unknown>, author: unknown) {
 const normalized = normalizeInsight(input,author);
 const now = new Date();
 const {data, error} = await client.from('community_posts').select('title,created_at').eq('kind','insight').eq('title',normalized.title).gte('created_at',new Date(now.getTime()-30*86400000).toISOString());
 if(error) throw new Error('중복 제목을 확인하지 못했습니다.');
 if(hasRecentInsight(normalized.title,data ?? [],now.getTime())) throw new Error('최근 30일 안에 같은 제목의 인사이트가 있습니다.');
 if(normalized.related_listing_id) {
  const {data:listing,error:listingError} = await client.from('listings').select('id').eq('id',normalized.related_listing_id).eq('type','partner').eq('visibility','published').maybeSingle();
  if(listingError || !listing) throw new Error('공개 등록 업체를 선택하세요.');
 }
 const id = randomUUID();
 const {error:insertError} = await client.from('community_posts').insert({...normalized,id,kind:'insight',author:'operator',state:'published',published_at:now.toISOString(),revision:randomUUID(),industry:'',region:'미정',volume:'',temperature:'미정'});
 if(insertError) throw new Error('인사이트를 저장하지 못했습니다. DB 마이그레이션과 연결을 확인하세요.');
 return id;
}
