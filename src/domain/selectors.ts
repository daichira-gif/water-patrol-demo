import type {AppState,Field,Status,Action} from './types';
import {day,addDays,validDate} from './dates';
export const labels:Record<Status,string>={DUE:'見回りに行く',WATERING:'入水中・止水確認',UNKNOWN:'記録を確認する',DEFERRED:'水あり・次回に再確認',SCHEDULED:'次回の予定あり',EXCLUDED:'この水管理の対象外'};
export const statuses=Object.keys(labels) as Status[];
export const effectiveEvents=(s:AppState,id:string)=>{const es=s.waterEvents.filter(e=>e.fieldId===id);const removed=new Set(es.filter(e=>e.action==='CORRECT').map(e=>e.payload.targetEventId));return es.filter(e=>e.action!=='CORRECT'&&!removed.has(e.eventId))};
export function derive(s:AppState,f:Field){let interval=f.checkIntervalDays;let next:string|null=null,started:string|null=null,completed:string|null=null,observed:string|null=null,lastAction='',lastActionAt='',reason='次回確認日の記録なし',conflict='';
for(const e of effectiveEvents(s,f.fieldId)){if(e.action==='SET_INTERVAL')interval=e.payload.days;if(e.action==='SET_NEXT_CHECK'){next=e.payload.date;reason=e.payload.reason}if(['START','COMPLETE','SKIP'].includes(e.action)){lastAction=e.action;lastActionAt=e.occurredAt}if(e.action==='START'){if(started)conflict='開始記録が重複';started=e.occurredAt}if(e.action==='COMPLETE'){if(!started)conflict='開始記録のない完了';started=null;completed=e.occurredAt;next=Number.isInteger(interval)&&interval!>=1&&interval!<=14?addDays(day(e.occurredAt),interval!):null;reason='入水完了を記録：完了日＋人が設定した確認間隔'}if(e.action==='SKIP'){if(started)conflict='入水中の見送り記録';observed=e.occurredAt;next=addDays(day(e.occurredAt),f.skipRecheckDays);reason='まだ水あり・今回は入水しない：観察日＋再確認間隔'}}
const missingReason=[conflict,(!Number.isInteger(interval)||interval!<1||interval!>14)?'基準確認間隔が未設定・不正':'',!next||!validDate(next)?'有効な次回確認日の記録なし':''].filter(Boolean).join('／');
const status:Status=!f.waterTrackingEnabled?'EXCLUDED':started?'WATERING':missingReason?'UNKNOWN':next!<=day(s.demoNow)?'DUE':lastAction==='SKIP'?'DEFERRED':'SCHEDULED';
const allowedActions:Action[]=!f.waterTrackingEnabled?[]:started?['COMPLETE']:['START','SKIP'];
return {status,nextCheckDate:next,wateringStartedAt:started,lastCompletedAt:completed,lastObservedAt:observed,lastAction,lastActionAt,checkIntervalDays:interval,missingReason,reason:status==='EXCLUDED'?'このデモの定期水管理対象外':status==='UNKNOWN'?missingReason:status==='WATERING'?'開始記録あり・完了記録なし':reason,allowedActions};}
export const counts=(s:AppState)=>Object.fromEntries(statuses.map(status=>[status,s.fields.filter(f=>derive(s,f).status===status).length])) as Record<Status,number>;
export const candidates=(s:AppState)=>s.fields.filter(f=>['DUE','WATERING','UNKNOWN'].includes(derive(s,f).status));
