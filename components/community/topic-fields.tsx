import { useId } from 'react';
import { topicTags, responders } from '@/lib/community-phase2';
export default function TopicFields({ tags = [], wanted = '' }: { tags?: string[]; wanted?: string }) {
 const id = useId();
 return <><fieldset><legend>주제 태그 (최대 3개)</legend><div className="community-tags">{topicTags.map(tag => <label key={tag}><input type="checkbox" name="tags" value={tag} defaultChecked={tags.includes(tag)} />#{tag}</label>)}</div></fieldset><div className="community-field"><label htmlFor={`${id}-wanted`}>원하는 답변자 (선택)</label><select id={`${id}-wanted`} name="wanted_responder" defaultValue={wanted}><option value="">선택 안 함</option>{responders.map(x => <option key={x}>{x}</option>)}</select></div></>;
}
