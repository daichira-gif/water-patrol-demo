import type {Action,AppState,Field,Status} from './types';
import {derive} from './selectors';
export const statusGuide:Record<Status,{label:string;meaning:string;action:string}>={
 DUE:{label:'見回りに行く',meaning:'決めておいた確認日になりました。',action:'現地で水を確認し、入水するか判断します。'},
 WATERING:{label:'入水中・止水確認',meaning:'入水開始の記録があり、完了が未記録です。',action:'現地で確認し、止水したら「入水完了」を押します。'},
 UNKNOWN:{label:'記録を確認する',meaning:'次の見回り日を決めるための記録や設定が足りません。',action:'担当者に前回の作業を確かめ、確認日を設定します。水不足という意味ではありません。'},
 DEFERRED:{label:'水あり・次回に再確認',meaning:'前回は「まだ水あり」と記録し、入水を見送りました。',action:'表示された次回確認日に、もう一度水を見ます。現在の水位を保証する表示ではありません。'},
 SCHEDULED:{label:'次回の予定あり',meaning:'次の見回り日はまだ先です。',action:'予定日に水を確認します。異変があれば予定を待たず現地で判断します。'},
 EXCLUDED:{label:'この水管理の対象外',meaning:'黒大豆など、今回の定期的な水管理に含めていないほ場です。',action:'別の作業計画で管理します。見回り不要という意味ではありません。'}
};
export const actionNames:Record<Action,string>={START:'入水開始',COMPLETE:'入水完了',SKIP:'まだ水あり・入水しない',SET_NEXT_CHECK:'次の見回り日を設定',SET_INTERVAL:'見回りの間隔を変更',CORRECT:'記録を訂正'};
export const dateLabel=(v:string|null|undefined)=>v?`${Number(v.slice(5,7))}月${Number(v.slice(8,10))}日`:'未設定';
export const timeLabel=(v:string)=>`${dateLabel(v)} ${v.slice(11,16)}`;
export const fieldLabel=(f:Field)=>f.fieldId;
export const nextAction=(s:AppState,f:Field)=>{const d=derive(s,f);return d.status==='DEFERRED'||d.status==='SCHEDULED'?`${dateLabel(d.nextCheckDate)}に水を確認`:statusGuide[d.status].action};
