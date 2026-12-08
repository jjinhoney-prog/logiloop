'use server';
import { assertAdmin } from '@/lib/auth';
import { createPost, moderateCommunity } from '@/lib/community-store';
import { revalidatePath } from 'next/cache';
export async function communityAction(input: Record<string, unknown>) {
 await assertAdmin();
 try {
  if (input.action === 'create') await createPost(input, 'operator'); else await moderateCommunity(input);
  for (const path of ['/community', '/admin/community', '/partners', '/sitemap.xml']) revalidatePath(path);
  revalidatePath('/community/[id]', 'page'); revalidatePath('/partners/[id]', 'page');
  return {};
 } catch (error) { return { error: error instanceof Error ? error.message : '저장하지 못했습니다.' }; }
}
