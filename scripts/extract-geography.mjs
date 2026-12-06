import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deserialize} from 'flatgeobuf/lib/mjs/geojson.js';
const bytes=new Uint8Array(readFileSync('.cache/geography/kyoto.fgb'));
const center=[135.4223961,35.25275802];
const bbox={minX:center[0]-.009,minY:center[1]-.007,maxX:center[0]+.009,maxY:center[1]+.007};
const rows=[];
for await(const f of deserialize(bytes,bbox)){if(f.geometry?.type==='MultiPolygon'&&f.geometry.coordinates.length===1)f.geometry={type:'Polygon',coordinates:f.geometry.coordinates[0]};const p=f.properties;if(f.geometry?.type==='Polygon'&&String(p.key).startsWith('26407')&&p.point_lng>=bbox.minX&&p.point_lng<=bbox.maxX&&p.point_lat>=bbox.minY&&p.point_lat<=bbox.maxY)rows.push(f)}
if(rows.length<30)throw Error(`範囲内の区画が不足しています: ${rows.length}`);
const centroid=f=>{const r=f.geometry.coordinates[0].slice(0,-1);return r.reduce((s,p)=>[s[0]+p[0]/r.length,s[1]+p[1]/r.length],[0,0])};
const distance=f=>{const p=centroid(f);return ((p[0]-center[0])*Math.cos(center[1]*Math.PI/180))**2+(p[1]-center[1])**2};
rows.sort((a,b)=>distance(a)-distance(b)||JSON.stringify(a.properties).localeCompare(JSON.stringify(b.properties)));
mkdirSync('public/geography',{recursive:true});
writeFileSync('.cache/geography/nearby-parcels.geojson',JSON.stringify({type:'FeatureCollection',features:rows},null,2));
const selected=rows.slice(0,30).map((f,i)=>({...f,properties:{...f.properties,trainingFieldId:`F${String(i+1).padStart(3,'0')}`}}));
writeFileSync('public/geography/parcels.geojson',JSON.stringify({type:'FeatureCollection',features:selected},null,2));
writeFileSync('public/geography/provenance.json',JSON.stringify({title:'農林水産省 筆ポリゴン2026年 京都府より升谷周辺30区画を抽出',source:'https://www.maff.go.jp/j/tokei/census/shuraku_data/2025/mb/index.html',center,centerSource:'https://www.pref.kyoto.jp/kotsu/documents/morinokyoto1.pdf',centerDescription:'京都府資料掲載の升谷バス停の位置。行政区域の重心ではない。',downloadedAt:new Date().toISOString(),sourceCrs:'EPSG:4612 JGD2000。経緯度をWeb地図に表示。測量用の精密な測地系補正は行わない。',sourceSha256:createHash('sha256').update(bytes).digest('hex'),selection:'升谷バス停から区画の頂点平均位置が近い順に30筆。地区境界での抽出ではない。',nearbyCount:rows.length,parcelCount:30,landNumber:'登記地番未確認。trainingFieldIdは教材用のほ場番号。',note:'区画形状は公開資料。作付け・面積属性・履歴・管理区分は架空。実農場の所有・耕作関係を示さない。'},null,2));
console.log('実区画30筆を抽出。属性項目:',Object.keys(rows[0].properties));
