import {test} from 'node:test';
import assert from 'node:assert/strict';
import seed from '../src/data/seed.json';
import {readFileSync} from 'node:fs';
import type {AppState,Action} from '../src/domain/types';
import {reduce} from '../src/domain/reducer';
import {derive,counts,candidates} from '../src/domain/selectors';
import {addDays,day} from '../src/domain/dates';
import {validate} from '../src/storage/localRepository';
import {aiExport} from '../src/views/aiExport';
const fresh=()=>structuredClone(seed) as AppState;
const op=(s:AppState,id:string,action:Action,payload={})=>reduce(s,{type:'WATER',operationId:`test-${s.revision}`,fieldId:id,action,payload});
const d=(s:AppState,id='F001')=>derive(s,s.fields.find(f=>f.fieldId===id)!);
test('固定教材30筆・6分類・通知12筆全ID・GeoJSON',()=>{const s=fresh();validate(s);assert.deepEqual(counts(s),{DUE:8,WATERING:3,UNKNOWN:1,DEFERRED:1,SCHEDULED:2,EXCLUDED:15});const n=reduce(s,{type:'NOTIFY',operationId:'n'});assert.deepEqual(n.notifications[0].items.map(i=>i.fieldId),[...Array.from({length:11},(_,i)=>`F${String(i+1).padStart(3,'0')}`),'F015']);assert.equal(s.fields.filter(f=>f.variety==='きぬむすめ').length,6);assert.equal(s.fields.filter(f=>f.variety==='つきあかり').length,6);for(const f of s.fields){const ring=f.geometry.coordinates[0];assert.deepEqual(ring[0],ring.at(-1));assert.ok(ring.length>=4);assert.ok(ring.every(p=>p[0]>135.41&&p[0]<135.44&&p[1]>35.24&&p[1]<35.27))}const geo=JSON.parse(readFileSync('public/geography/parcels.geojson','utf8'));assert.equal(new Set(geo.features.map((f:any)=>f.properties.polygon_uuid)).size,30);for(const f of s.fields)assert.deepEqual(f.geometry,geo.features.find((p:any)=>p.properties.trainingFieldId===f.fieldId).geometry)});
test('連続実演：SKIP → START → COMPLETE → 通知10筆',()=>{let s=reduce(fresh(),{type:'NOTIFY',operationId:'n0'});const previous=d(s).lastCompletedAt;s=op(s,'F001','SKIP');assert.deepEqual(counts(s),{DUE:7,WATERING:3,UNKNOWN:1,DEFERRED:2,SCHEDULED:2,EXCLUDED:15});assert.equal(d(s).nextCheckDate,'2027-06-11');assert.equal(d(s).lastCompletedAt,previous);assert.equal(d(s).checkIntervalDays,4);s=op(s,'F002','START');assert.equal(counts(s).WATERING,4);s=op(s,'F002','COMPLETE');assert.deepEqual(counts(s),{DUE:6,WATERING:3,UNKNOWN:1,DEFERRED:2,SCHEDULED:3,EXCLUDED:15});assert.equal(d(s,'F002').nextCheckDate,'2027-06-14');s=reduce(s,{type:'NOTIFY',operationId:'n1'});assert.equal(s.notifications[0].items.length,12);assert.equal(s.notifications[1].items.length,10);assert.ok(s.notifications[1].items.every(i=>!['F001','F002'].includes(i.fieldId)));validate(s)});
test('不許可操作・対象外・学習なし',()=>{const s=fresh();assert.throws(()=>op(s,'F009','SKIP'));assert.throws(()=>op(s,'F001','COMPLETE'));for(const a of ['START','SKIP','COMPLETE','SET_NEXT_CHECK','SET_INTERVAL','CORRECT'] as Action[])assert.throws(()=>op(s,'F016',a));const started=op(s,'F001','START');assert.equal(d(started).checkIntervalDays,4);assert.equal(d(started).lastCompletedAt,d(s).lastCompletedAt);assert.equal('waterSufficient' in d(op(started,'F001','COMPLETE')),false)});
test('重複operationId・古いカードは書込不可',()=>{const s=fresh(),cmd={type:'WATER' as const,operationId:'unique',fieldId:'F001',action:'SKIP' as const,expectedRevision:2};const n=reduce(s,cmd);assert.equal(reduce(n,cmd),n);assert.throws(()=>reduce(n,{...cmd,operationId:'other'}),/更新されています/)});
test('最後の業務イベント訂正・原記録と理由保持',()=>{let s=op(fresh(),'F001','SKIP');const target=s.waterEvents.at(-1)!.eventId;s=op(s,'F001','CORRECT',{targetEventId:target,reason:'入力間違い'});assert.equal(d(s).status,'DUE');assert.ok(s.waterEvents.some(e=>e.eventId===target));assert.equal(s.waterEvents.at(-1)?.payload.reason,'入力間違い');assert.throws(()=>op(s,'F001','CORRECT',{targetEventId:s.waterEvents.at(-1)!.eventId,reason:'不可'}));validate(s)});
test('JST暦日：月末・年末・閏日・時差',()=>{assert.equal(addDays('2027-01-31',1),'2027-02-01');assert.equal(addDays('2027-12-31',1),'2028-01-01');assert.equal(addDays('2028-02-28',1),'2028-02-29');assert.equal(addDays('2028-02-29',1),'2028-03-01');assert.equal(day('2027-06-09T15:00:00Z'),'2027-06-10');assert.equal(fresh().demoNow,'2027-06-10T06:00:00+09:00')});
test('翌朝：入水中を維持・見送りはDUE',()=>{let s=op(fresh(),'F001','SKIP');const logs=s.waterEvents.length;s=reduce(s,{type:'NEXT_DAY',operationId:'tomorrow'});assert.equal(d(s).status,'DUE');assert.equal(d(s,'F009').status,'WATERING');assert.equal(logs,s.waterEvents.length)});
test('UNKNOWNを通知とAIへ・対象外を除外',()=>{const s=fresh(),a=aiExport(s,'today','F001');assert.equal(a.total,12);assert.ok(a.text.includes('F015'));assert.ok(a.text.includes('有効な次回確認日の記録なし'));assert.ok(!a.ids.includes('F016'));assert.equal(candidates(s).length,12)});
test('AI向け資料末尾の抽出方法が選択範囲と一致する',()=>{
 const s=fresh();
 for(const [scope,total,description] of [
  ['today',12,'水管理対象外を除き、入水中、記録不足、確認日が今日以前のほ場を抽出しました。'],
  ['managed',15,'確認日や状況にかかわらず、水管理対象のほ場をすべて抽出しました。'],
  ['selected',1,'選択したほ場番号に一致するほ場を対象にしました。水管理の対象かどうかや確認日、状況による絞り込みはしていません。'],
 ] as const){
  const a=aiExport(s,scope,'F016');
  assert.equal(a.total,total,scope);
  assert.equal(a.ids.split(', ').includes('F016'),scope==='selected',scope);
  assert.equal(a.combined.split('【選び方と注意】\n')[1]?.split('\n')[0],description+'水不足を判定した一覧ではありません。',scope);
 }
});
test('間隔変更は次回日不変・明示日付と理由必須・入水は継続',()=>{let s=op(fresh(),'F001','SET_INTERVAL',{days:7});assert.equal(d(s).nextCheckDate,'2027-06-10');assert.equal(d(s).checkIntervalDays,7);assert.throws(()=>op(s,'F001','SET_INTERVAL',{days:1.5}));assert.throws(()=>op(s,'F001','SET_NEXT_CHECK',{date:'2027-02-30',reason:'x'}));assert.throws(()=>op(s,'F001','SET_NEXT_CHECK',{date:'2027-06-12',reason:''}));s=op(s,'F009','SET_NEXT_CHECK',{date:'2027-06-12',reason:'明示設定'});assert.equal(d(s,'F009').status,'WATERING')});
test('欠損設定は観察後もUNKNOWN・入水中は不足を併記',()=>{let s=fresh();s.fields[0].checkIntervalDays=null;s=op(s,'F001','SKIP');assert.equal(d(s).status,'UNKNOWN');s=op(s,'F001','START');assert.equal(d(s).status,'WATERING');assert.ok(d(s).missingReason);s=op(s,'F001','COMPLETE');assert.equal(d(s).nextCheckDate,null);assert.equal(d(s).status,'UNKNOWN')});
test('保存の検証：破損・ID参照・履歴不整合・同値往復',()=>{assert.deepEqual(validate(JSON.parse(JSON.stringify(fresh()))),fresh());for(const mutate of [(s:AppState)=>s.fields.pop(),(s:AppState)=>s.waterEvents[0].fieldId='invalid',(s:AppState)=>s.waterEvents[0].fieldRevisionAfter=999,(s:AppState)=>s.demoNow='invalid']){const s=fresh();mutate(s);assert.throws(()=>validate(s))}});

test('旧版の作業記録を保持して公開区画へ移行',()=>{const old=fresh();old.seedVersion='2027-06-v1';old.fields[0].geometry={type:'Polygon',coordinates:[[[135.4,35.2],[135.401,35.2],[135.401,35.201],[135.4,35.2]]]};const upgraded=reduce(old,{type:'MIGRATE_GEOGRAPHY',operationId:'migration'});validate(upgraded);assert.deepEqual(upgraded.waterEvents,old.waterEvents);assert.deepEqual(counts(upgraded),counts(old));assert.equal(upgraded.seedVersion,'2027-06-realmap-v2');assert.deepEqual(upgraded.fields[0].geometry,seed.fields[0].geometry);assert.equal(reduce(upgraded,{type:'MIGRATE_GEOGRAPHY',operationId:'migration2'}),upgraded)});
