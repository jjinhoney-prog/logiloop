import { expect, test, vi } from 'vitest';
vi.mock('@/lib/community-store',()=>({publicPosts:async()=>[{id:'one',tags:['3PL'],title:'질문'}],publicAnswers:async()=>[]}));
import {generateMetadata} from '@/app/community/tag/[slug]/page';
test('unknown and empty tags return 404; populated tags expose canonical metadata',async()=>{
 for(const slug of ['unknown','냉동냉장']) await expect(generateMetadata({params:Promise.resolve({slug})})).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
 expect(await generateMetadata({params:Promise.resolve({slug:'3PL'})})).toMatchObject({alternates:{canonical:'/community/tag/3PL'}});
});
