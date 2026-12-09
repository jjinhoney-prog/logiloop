/** 서버에서 읽어 공개 노출 여부만 클라이언트에 전달합니다. */
export function isCommunityPublic() {
  return process.env.COMMUNITY_PUBLIC === '1';
}
