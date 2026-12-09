import { officialPartnerMedia } from './official-partner-media';
export function partnerLogoUrl(item:{id:string;imageUrl?:string}) { return item.imageUrl || officialPartnerMedia[item.id]?.logo.url; }
