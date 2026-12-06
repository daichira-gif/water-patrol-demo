import {test,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';
const key='masutani-training-v1';
const errors=new WeakMap<object,string[]>();
test.afterEach(async({page})=>{expect(errors.get(page)??[]).toEqual([])});
test.beforeEach(async({page})=>{const list:string[]=[];errors.set(page,list);page.on('pageerror',e=>list.push(e.message));page.on('dialog',d=>d.accept());await page.goto('/')});
test('今日の12筆と実地図、操作後10筆、履歴・AI共有',async({page})=>{
 await expect(page.locator('.message')).toHaveCount(12);
 await expect(page.locator('.detail')).toHaveCount(0);
 await expect(page.locator('.stats')).toHaveCount(0);
 await expect(page.locator('.message').first()).not.toContainText('リビジョン');
 expect(await page.locator('.leaflet-tile-loaded').count()).toBeGreaterThan(0);
 await page.locator('.message[data-card=F001] [data-action=SKIP]').click();
 await expect(page.locator('.message')).toHaveCount(11);
 await page.locator('.message[data-card=F002] [data-action=START]').click();
 await expect(page.locator('.message[data-card=F002]')).toContainText('入水中・止水確認');
 await page.locator('.message[data-card=F002] [data-action=COMPLETE]').click();
 await expect(page.locator('.message')).toHaveCount(10);
 await page.locator('[data-view=fields]').click();
 await expect(page.locator('[data-count=DUE]')).toHaveText('6筆');
 await page.locator('[data-view=records]').click();
 await page.locator('#table').selectOption('WaterEvents');
 await expect(page.locator('tbody')).toContainText('まだ水あり・入水しない');
 await expect(page.locator('tbody')).not.toContainText('MOCK_LINE');
 await page.locator('[data-view=ai]').click();
 await expect(page.locator('.expectation')).toContainText('10筆');
 await expect(page.locator('.expectation')).not.toContainText('F001');
 await page.reload();await expect(page.locator('.message')).toHaveCount(10);
});
test('地図クリックで詳細へ、各区分から必要な行動が分かる',async({page})=>{
 await page.locator('[data-map-field=F001]').click({force:true});
 await expect(page.locator('.detail')).toContainText('F001 の記録');
 await expect(page.locator('.detail')).toContainText('次にすること');
 await page.getByRole('button',{name:'地図に戻る'}).click();
 await page.locator('[data-view=fields]').click();
 for(const status of ['UNKNOWN','DEFERRED','SCHEDULED']){
  await page.locator(`[data-status=${status}]`).click();
  await expect(page.locator('.guidance')).toBeVisible();
  await expect(page.locator('[data-map-field]')).toHaveCount(status==='SCHEDULED'?2:1);
 }
 await page.getByRole('button',{name:'すべてのほ場を表示'}).click();
 await expect(page.locator('[data-map-field]')).toHaveCount(30);
});
test('通知のスナップショット保持と古い操作の拒否',async({page})=>{
 await page.getByRole('button',{name:'講師用設定'}).click();
 await page.getByRole('button',{name:'今日の通知を保存'}).click();
 await page.locator('.message[data-card=F001] [data-action=SKIP]').click();
 await page.locator('.admin summary').click();
 const old=page.locator('.historical-card').filter({has:page.locator('[data-field=F001]')});
 await expect(old).toContainText('情報更新あり');
 await old.locator('[data-action=SKIP]').click();
 await expect(page.locator('#notice')).toContainText('更新されています');
 await expect(page.locator('.notification h3')).toContainText('12筆');
});
test('看板CRUD・文字列の安全性・水管理と独立',async({page})=>{
 await page.locator('[data-view=fields]').click();
 await page.getByText('ほ場を番号から探す・位置メモ',{exact:true}).click();
 await page.getByRole('button',{name:'立て看板を追加',exact:true}).click();
 await page.locator('#map').click({position:{x:20,y:260}});
 await page.locator('#boardTitle').fill('<img src=x onerror=alert(1)>');
 await page.locator('#boardSave').click();
 await page.getByText('ほ場を番号から探す・位置メモ',{exact:true}).click();
 await expect(page.locator('.board-list')).toContainText('<img src=x onerror=alert(1)>');
 await expect(page.locator('.board-list img')).toHaveCount(0);
 await expect(page.locator('[data-count=DUE]')).toHaveText('8筆');
 await page.locator('.board-list button').last().click();
 await page.locator('#boardTitle').fill('変更した看板');await page.locator('#boardSave').click();
 await page.getByText('ほ場を番号から探す・位置メモ',{exact:true}).click();
 await page.getByRole('button',{name:'⚑ 変更した看板',exact:true}).click();await page.locator('#boardDelete').click();
 await expect(page.locator('.board-list button')).toHaveCount(6);
});
test('JSON往復・保存保持・リセット',async({page})=>{
 await page.locator('.message[data-card=F001] [data-action=SKIP]').click();
 await page.getByRole('button',{name:'講師用設定'}).click();
 const before=await page.evaluate(k=>localStorage.getItem(k)!,key);
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'JSONを保存'}).click();
 await (await dl).saveAs('evidence/export-snapshot-v2.json');
 await page.getByRole('button',{name:'初期状態へリセット'}).click();await expect(page.locator('.message')).toHaveCount(12);
 await page.locator('#import').setInputFiles({name:'snapshot.json',mimeType:'application/json',buffer:Buffer.from(before)});
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(before);
 await page.reload();await expect(page.locator('.message')).toHaveCount(11);
});
test('保存できない場合は元の状態',async({page})=>{
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('quota','QuotaExceededError')}});
 await page.locator('.message[data-card=F001] [data-action=SKIP]').click();await expect(page.locator('#notice')).toContainText('前の状態を保持');await expect(page.locator('.message')).toHaveCount(12);
});
test('破損データを保護・別タブ更新で停止',async({page,context})=>{
 await page.evaluate(k=>localStorage.setItem(k,'{broken'),key);await page.reload();
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('{broken');
 await expect(page.getByRole('button',{name:'元データをダウンロード'})).toBeVisible();
 await page.getByRole('button',{name:'講師用設定'}).click();await page.getByRole('button',{name:'初期状態へリセット'}).click();
 const second=await context.newPage();await second.goto('/');await second.locator('.message[data-card=F001] [data-action=SKIP]').click();
 await expect(page.locator('#notice')).toContainText('別タブ');await expect(page.locator('.message[data-card=F001] [data-action=SKIP]')).toBeDisabled();
});
test('地図タイル欠損でも区画と記録は使える',async({page})=>{
 await page.route('**/geography/tiles/**',r=>r.abort());await page.reload();
 await expect(page.locator('#notice')).toContainText('背景地図を読み込めません');
 await expect(page.locator('[data-map-field]')).toHaveCount(12);
 await page.locator('.message[data-card=F001] [data-action=SKIP]').click();await expect(page.locator('.message')).toHaveCount(11);
});
test('日本語相談文コピー・失敗時の手動コピー・送信なし',async({page,context})=>{
 const external:string[]=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173'))external.push(r.url())});
 await context.grantPermissions(['clipboard-read','clipboard-write']);await page.locator('[data-view=ai]').click();
 await page.getByRole('button',{name:'AIへの相談文をコピー',exact:true}).click();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await page.locator('#combined').inputValue());
 expect(await page.locator('#combined').inputValue()).not.toMatch(/derivedStatus|nextCheckDate|snapshotId|DUE|UNKNOWN/);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}},configurable:true}));
 await page.getByRole('button',{name:'AIへの相談文をコピー',exact:true}).click();
 await expect(page.locator('#notice')).toContainText('Ctrl+C');await expect(page.locator('#combined')).toBeVisible();
 expect(await page.locator('#combined').evaluate((e:HTMLTextAreaElement)=>e.selectionEnd-e.selectionStart)).toBeGreaterThan(100);
 expect(external).toEqual([]);
});
test('不明focusの案内と既知focusの詳細',async({page})=>{
 await page.goto('/?focus=INVALID');await expect(page.locator('#notice')).toContainText('不明なほ場ID');
 await page.goto('/?focus=F015');await expect(page.locator('.detail')).toContainText('担当者に前回の作業を確かめ');
});
for(const [width,height] of [[1920,1080],[1366,768],[390,844]])test(`新UI表示 ${width}x${height}`,async({page})=>{
 mkdirSync('evidence/v2',{recursive:true});await page.setViewportSize({width,height});
 for(const view of ['patrol','fields','records','ai']){
  await page.locator(`[data-view=${view}]`).click();await expect(page.locator(`[data-view=${view}]`)).toHaveAttribute('aria-current','page');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.mouse.move(0,0);await page.screenshot({path:`evidence/v2/${view}-${width}.png`,fullPage:true});
 }
 await page.locator('[data-view=patrol]').click();await page.locator('.message[data-card=F001] .field-link').click();
 await page.screenshot({path:`evidence/v2/detail-${width}.png`,fullPage:true});
});
