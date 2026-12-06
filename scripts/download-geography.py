from pathlib import Path
import urllib.request, zipfile, sys, math, json, time
root=Path(__file__).resolve().parent.parent
cache=root/'.cache/geography';cache.mkdir(parents=True,exist_ok=True)
def get(url,path):
 if path.exists() and path.stat().st_size: return
 path.parent.mkdir(parents=True,exist_ok=True)
 print('取得:',url,flush=True)
 for attempt in range(3):
  try:
   with urllib.request.urlopen(url,timeout=90) as r,open(str(path)+'.partial','wb') as out:
    while chunk:=r.read(1024*1024):out.write(chunk)
   Path(str(path)+'.partial').replace(path);return
  except Exception:
   if attempt==2:raise
   time.sleep(2)
if len(sys.argv)==1:
 base='https://www.maff.go.jp/j/tokei/census/shuraku_data/2025/mb/MB0001_2026_2025_26.zip.'
 for n in ['001','002']:get(base+n,cache/('kyoto.zip.'+n))
 combined=cache/'kyoto.zip'
 with combined.open('wb') as out:
  for n in ['001','002']:
   with (cache/('kyoto.zip.'+n)).open('rb') as src:
    while chunk:=src.read(1024*1024):out.write(chunk)
 with zipfile.ZipFile(combined) as z:
  names=[n for n in z.namelist() if n.lower().endswith('.fgb')]
  if len(names)!=1:raise RuntimeError('FGB構成を確認してください: '+str(names))
  with z.open(names[0]) as src,(cache/'kyoto.fgb').open('wb') as out:
   while chunk:=src.read(1024*1024):out.write(chunk)
 print('京都府の区画データ取得完了',flush=True)
else:
 data=json.loads((root/'public/geography/parcels.geojson').read_text())
 points=[p for f in data['features'] for ring in f['geometry']['coordinates'] for p in ring]
 west,east=min(p[0] for p in points)-.003,max(p[0] for p in points)+.003
 south,north=min(p[1] for p in points)-.002,max(p[1] for p in points)+.002
 def tile(lng,lat,z):return (int((lng+180)/360*2**z),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z))
 manifest=[]
 for layer in ['pale','seamlessphoto']:
  ext='jpg' if layer=='seamlessphoto' else 'png'
  for z in [14,15,16,17]:
   x0,y0=tile(west,north,z);x1,y1=tile(east,south,z)
   for x in range(x0,x1+1):
    for y in range(y0,y1+1):
     url=f'https://cyberjapandata.gsi.go.jp/xyz/{layer}/{z}/{x}/{y}.{ext}'
     target=root/f'public/geography/tiles/{layer}/{z}/{x}/{y}.{ext}'
     try:get(url,target);manifest.append({'url':url,'path':str(target.relative_to(root))})
     except Exception as e:print('取得できないタイル:',url,str(e),flush=True)
 (root/'public/geography/tiles-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
 print('地図タイル保存:',len(manifest),'枚。終了しました。',flush=True)
