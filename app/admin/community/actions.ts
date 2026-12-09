'use server';
import { moderatePartnerPost, saveRoom } from '@/lib/partner-post-store';
import { assertAdmin } from '@/lib/auth';
import { createInsight, createPost, createOperatorAnswer, moderateCommunity } from '@/lib/community-store';
import { revalidatePath } from 'next/cache';
export async function communityAction(input: Record<string, unknown>) {
 await assertAdmin();
 try {
  if (input.action === 'insight') await createInsight(input); else if (input.action === 'operator-answer') await createOperatorAnswer(input.post_id, input.content); else if (input.action === 'room') await saveRoom(input); else if (input.action === 'news') await moderatePartnerPost(input); else if (input.action === 'create') await createPost(input, 'operator'); else await moderateCommunity(input);
  for (const path of ['/network', '/community', '/admin/community', '/partners', '/sitemap.xml']) revalidatePath(path);
  revalidatePath('/community/tag/[slug]', 'page'); revalidatePath('/community/[id]', 'page'); revalidatePath('/partners/[id]', 'page');
  return {};
 } catch (error) { return { error: error instanceof Error ? error.message : '저장하지 못했습니다.' }; }
}
