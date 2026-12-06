import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {AppState,Field} from '../domain/types';
import {derive,labels} from '../domain/selectors';
import location from '../data/location.json';
export const colors:Record<string,string>={DUE:'#b96a11',WATERING:'#1b6fb1',UNKNOWN:'#ab3557',DEFERRED:'#8057a2',SCHEDULED:'#308369',EXCLUDED:'#78857f'};
export function createMap(el:HTMLElement,s:AppState,fields:Field[],selected:string,mode:string,background:string,onSelect:(id:string)=>void,onPoint:(lat:number,lng:number)=>void,onBoard:(id:string)=>void,onError:()=>void){
 const map=L.map(el,{attributionControl:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,zoomSnap:.25}).setView([location.center[1],location.center[0]],16);
 if(background!=='none'){
  const ext=background==='seamlessphoto'?'jpg':'png';
  // 同梱した地理院タイルだけを読む。ブラウザから外部へ取得しない。
  const layer=L.tileLayer(`/geography/tiles/${background}/{z}/{x}/{y}.${ext}`,{minZoom:14,maxNativeZoom:17,maxZoom:20}).addTo(map);
  let failed=false;layer.on('tileerror',()=>{if(!failed){failed=true;onError()}});
 }
 const all=L.featureGroup();
 const labelEntries:{fieldId:string;poly:L.Polygon;label:HTMLSpanElement}[]=[];
 for(const f of fields){
  const rings=f.geometry.coordinates.map(r=>r.map(p=>[p[1],p[0]] as L.LatLngTuple));
  const d=derive(s,f),color=mode==='water'?colors[d.status]:f.crop==='soybean'?'#8765a7':f.variety==='きぬむすめ'?'#3d876d':f.variety==='つきあかり'?'#a27c22':'#4e839e';
  const poly=L.polygon(rings,{color:f.fieldId===selected?'#152e25':color,weight:f.fieldId===selected?4:2,fillColor:color,fillOpacity:.5}).addTo(map);
  const label=document.createElement('span');label.textContent=f.fieldId;
  poly.bindTooltip(label,{permanent:false,direction:'center',className:'field-label'});
  labelEntries.push({fieldId:f.fieldId,poly,label});
  poly.on('click',e=>{if(e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);onSelect(f.fieldId)});
  const path=poly.getElement();if(path){path.setAttribute('tabindex','0');path.setAttribute('role','button');path.setAttribute('aria-label',`${f.fieldId} ${labels[d.status]} 詳細を開く`);path.setAttribute('data-map-field',f.fieldId);path.addEventListener('keydown',e=>{if((e as KeyboardEvent).key==='Enter'){e.preventDefault();onSelect(f.fieldId)}})}
  all.addLayer(poly);
 }
 if(fields.length)map.fitBounds(all.getBounds(),{padding:[38,38],maxZoom:19,animate:false});
 const updateLabels=()=>{const occupied:{x:number;y:number}[]=[];for(const entry of [...labelEntries].sort((a,b)=>Number(b.fieldId===selected)-Number(a.fieldId===selected))){const point=map.latLngToContainerPoint(entry.poly.getBounds().getCenter());const show=(map.getZoom()>=17||entry.fieldId===selected)&&!occupied.some(p=>Math.abs(p.x-point.x)<62&&Math.abs(p.y-point.y)<30);if(show)occupied.push(point);entry.poly.unbindTooltip();entry.poly.bindTooltip(entry.label,{permanent:show,direction:'center',className:'field-label'})}};
 map.on('zoomend',updateLabels);updateLabels();
 for(const b of s.signboards){if(b.fieldId&&!fields.some(f=>f.fieldId===b.fieldId))continue;const marker=L.circleMarker([b.lat,b.lng],{radius:6,color:'#142a23',fillColor:'#fff',fillOpacity:1}).addTo(map);const label=document.createElement('span');label.textContent=`⚑ ${b.title}`;marker.bindTooltip(label);marker.on('click',e=>{if(e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);onBoard(b.boardId)})}
 map.on('click',e=>onPoint(e.latlng.lat,e.latlng.lng));
 const timer=setTimeout(()=>map.invalidateSize(),0);map.on('unload',()=>clearTimeout(timer));return map;
}
