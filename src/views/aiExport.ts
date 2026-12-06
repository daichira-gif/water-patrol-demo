import type {AppState} from '../domain/types';
import {candidates,derive,counts,labels,statuses} from '../domain/selectors';
import {actionNames,dateLabel,nextAction,timeLabel} from '../domain/presentation';
import location from '../data/location.json';
export const promptText=`農場の担当者へ渡す、今日の見回り連絡文の下書きを作ってください。
以下は研修用の架空の営農記録です。地図や区画が実在しても、実際の所有・作付け・水位を示しません。
材料に書かれたデモ日時を使い、実際の今日の日付へ置き換えないでください。

「見回りに行く」「入水中・止水確認」「記録を確認する」を分け、地区ごとに整理してください。
各区分の件数と全ほ場番号を示し、材料と照合してください。ほ場番号を登記地番として扱わないでください。
不足や矛盾は推測せず、担当者への質問として挙げてください。
続けて、そのまま読み上げられる短い連絡文の下書きを作ってください。
確認日が来たことは水切れや入水の必要性を意味しません。止水、安全、作業の優先順位を推測で断定しないでください。
記録がないものを「問題なし」「未実施」と決めつけないでください。
連絡の送信やデータ変更はせず、下書きまでにしてください。`;
export function aiExport(s:AppState,scope:string,selected:string){
 const fs=scope==='managed'?s.fields.filter(f=>f.waterTrackingEnabled):scope==='selected'?s.fields.filter(f=>f.fieldId===selected):candidates(s);
 const selectionDescription=scope==='managed'
  ?'確認日や状況にかかわらず、水管理対象のほ場をすべて抽出しました。'
  :scope==='selected'
   ?'選択したほ場番号に一致するほ場を対象にしました。水管理の対象かどうかや確認日、状況による絞り込みはしていません。'
   :'水管理対象外を除き、入水中、記録不足、確認日が今日以前のほ場を抽出しました。';
 const quote=(v:unknown)=>'"'+String(v??'').replaceAll('"','""')+'"';
 const rows=fs.map(f=>{const d=derive(s,f);return [f.fieldId,`教材${f.areaId}地区`,f.crop==='rice'?`水稲 ${f.variety}`:'黒大豆',labels[d.status],d.nextCheckDate??'未設定',d.lastAction?actionNames[d.lastAction as keyof typeof actionNames]:'記録なし',d.lastActionAt?timeLabel(d.lastActionAt):'記録なし',d.missingReason||'なし',nextAction(s,f)]});
 const csv=[['ほ場番号（地番未確認）','教材上の地区','作物','現在の状況','次の見回り日','最後の作業','記録日時','足りない記録','次にすること'],...rows].map(r=>r.map(quote).join(',')).join('\r\n');
 const ids=fs.map(f=>f.fieldId).join(', '),cs=counts(s);
 const text=`【今日の見回り資料】\n研修用：営農記録は架空。${location.realParcels?'区画形状は農林水産省の公開資料を使用。':'実区画データは準備中。'}ほ場番号は登記地番ではありません。\n基準日時：${s.demoNow}\n資料作成日時：${s.demoNow}\n資料番号：${s.seedVersion}-r${s.revision}\n記録の更新番号：${s.revision}\n全ほ場：30筆（水管理対象15筆）\n対象範囲：${scope==='managed'?'水管理の対象すべて':scope==='selected'?'選んだほ場':'今日確認するほ場'}\n対象件数: ${fs.length}\n全ほ場番号：${ids}\n全体の状況：${statuses.map(k=>`${labels[k]} ${cs[k]}筆`).join('／')}\n\n【一覧】\n${rows.map(r=>`${r[0]}（${r[1]}・${r[2]}）\n  状況：${r[3]}／次の見回り日：${r[4]}\n  最後の作業：${r[5]}（${r[6]}）\n  足りない記録：${r[7]}\n  次にすること：${r[8]}`).join('\n\n')}\n\n【選び方と注意】\n${selectionDescription}水不足を判定した一覧ではありません。\n見回り間隔は人が設定した1〜14日です。「まだ水あり」の次回確認は教材値1日後です。日数の自動学習はありません。入水中は翌日になっても自動完了しません。\n実際の水位や作業の要否は現地で確認してください。`;
 return {csv,ids,total:fs.length,text,fields:fs,combined:promptText+'\n\n'+text};
}
