import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import { publishInsight } from '../lib/community-insight-publish.ts';
try {
 const file = process.argv[2];
 if (!file) throw new Error('사용법: node --env-file=<env> --experimental-strip-types scripts/post-insight.mts <json파일>');
 const input: unknown = JSON.parse(await readFile(file,'utf8'));
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('JSON 객체를 입력하세요.');
 const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
 if (!url || !key) throw new Error('SUPABASE_URL 및 SUPABASE_SERVICE_ROLE_KEY가 필요합니다.');
 const client = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const id = await publishInsight(client,input as Record<string,unknown>,'operator');
 console.log(JSON.stringify({id,url:`https://logiloop.vercel.app/community/${id}`}));
} catch(error) { console.error(error instanceof Error ? error.message : '게시 실패'); process.exitCode = 1; }
