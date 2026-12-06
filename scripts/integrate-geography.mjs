import {readFileSync,writeFileSync} from 'node:fs';
const seed=JSON.parse(readFileSync('src/data/seed.json','utf8'));
const geo=JSON.parse(readFileSync('public/geography/parcels.geojson','utf8'));
if(geo.features.length!==30)throw Error('30筆が必要です');
for(const f of seed.fields){const parcel=geo.features.find(p=>p.properties.trainingFieldId===f.fieldId);if(!parcel||parcel.geometry.type!=='Polygon')throw Error('区画の対応が不正');f.geometry=parcel.geometry;f.name=`ほ場 ${f.fieldId}`;for(const b of seed.signboards.filter(b=>b.fieldId===f.fieldId)){b.lng=f.geometry.coordinates[0][0][0];b.lat=f.geometry.coordinates[0][0][1]}}
seed.seedVersion='2027-06-realmap-v2';
writeFileSync('src/data/seed.json',JSON.stringify(seed,null,2)+'\n');
writeFileSync('src/data/fields.geojson',JSON.stringify(geo,null,2)+'\n');
const location=JSON.parse(readFileSync('src/data/location.json','utf8'));location.realParcels=true;writeFileSync('src/data/location.json',JSON.stringify(location,null,2)+'\n');
console.log('実区画と教材30筆の対応を固定保存しました。');
