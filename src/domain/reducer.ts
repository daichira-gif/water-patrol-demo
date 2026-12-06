import seed from '../data/seed.json';
import type {AppState,Command,Board} from './types';
import {derive,effectiveEvents,candidates} from './selectors';
import {iso,day,addDays,validDate} from './dates';
export function reduce(state:AppState,c:Command):AppState {if(state.processedOperationIds.includes(c.operationId))return state;const s=structuredClone(state),now=s.demoNow;
if(c.type==='MIGRATE_GEOGRAPHY'){if(s.seedVersion===seed.seedVersion)return state;for(const f of s.fields){const replacement=seed.fields.find(x=>x.fieldId===f.fieldId)!;const old=f.geometry.coordinates[0][0],next=replacement.geometry.coordinates[0][0];for(const b of s.signboards.filter(b=>b.fieldId===f.fieldId)){b.lng+=next[0]-old[0];b.lat+=next[1]-old[1]}f.geometry=structuredClone(replacement.geometry) as typeof f.geometry;f.name=replacement.name}s.seedVersion=seed.seedVersion;}else if(c.type==='WATER'){const f=s.fields.find(f=>f.fieldId===c.fieldId);if(!f)throw Error('ほ場が見つかりません');if(c.expectedRevision!==undefined&&c.expectedRevision!==f.fieldRevision)throw Error('更新されています。最新情報を表示しました。古いカードからは更新できません');if(!f.waterTrackingEnabled)throw Error('定期水管理対象外です');const d=derive(s,f),action=c.action!,p=c.payload??{};
if(['START','COMPLETE','SKIP'].includes(action)&&!d.allowedActions.includes(action))throw Error('現在の状態では操作できません');
if(action==='SET_INTERVAL'&&(!Number.isInteger(p.days)||p.days<1||p.days>14))throw Error('確認間隔は整数1〜14日です');
if(action==='SET_NEXT_CHECK'&&(!validDate(p.date)||!p.reason?.trim()))throw Error('有効な日付と理由が必要です');
if(action==='CORRECT'){const last=effectiveEvents(s,f.fieldId).at(-1);if(!last||last.eventId!==p.targetEventId||!p.reason?.trim())throw Error('最後の業務イベントと訂正理由が必要です')}
if(!['START','COMPLETE','SKIP','SET_INTERVAL','SET_NEXT_CHECK','CORRECT'].includes(action))throw Error('不正な操作');
s.waterEvents.push({eventId:`event-${c.operationId}`,operationId:c.operationId,fieldId:f.fieldId,occurredAt:now,recordedAt:now,actorId:'デモA',source:c.source??'WEB',action,payload:p,fieldRevisionBefore:f.fieldRevision,fieldRevisionAfter:++f.fieldRevision});s.demoNow=iso(Date.parse(now)+60000);
}else if(c.type==='NEXT_DAY'){s.demoNow=addDays(day(now),1)+'T06:00:00+09:00'}
else if(c.type==='NOTIFY'){s.notifications.push({notificationId:`notice-${c.operationId}`,generatedAt:now,stateRevision:s.revision,items:candidates(s).map(f=>{const d=derive(s,f);return {fieldId:f.fieldId,fieldRevision:f.fieldRevision,derivedStatus:d.status,reason:d.reason,nextCheckDate:d.nextCheckDate,allowedActions:d.allowedActions}})})}
else if(c.type==='BOARD_SAVE'){const b=c.payload as Board|undefined;if(!b||!b.title?.trim()||!['デモA','デモB'].includes(b.actorId)||!['位置メモ','作業中の申告','作業完了の記録','注意メモ'].includes(b.category)||!Number.isFinite(b.lat)||!Number.isFinite(b.lng)||Math.abs(b.lat)>90||Math.abs(b.lng)>180)throw Error('看板の入力を確認してください');const at=s.signboards.findIndex(x=>x.boardId===b.boardId);const board={...b,updatedAt:now};if(at<0)s.signboards.push(board);else s.signboards[at]=board;s.demoNow=iso(Date.parse(now)+60000)}
else if(c.type==='BOARD_DELETE'){s.signboards=s.signboards.filter(b=>b.boardId!==c.payload?.boardId);s.demoNow=iso(Date.parse(now)+60000)}else throw Error('不正な操作');
s.revision++;s.processedOperationIds.push(c.operationId);return s;}
