export const iso=(ms:number)=>new Date(ms+9*3600000).toISOString().replace('Z','+09:00');
export const day=(v:string)=>iso(Date.parse(v)).slice(0,10);
export const addDays=(d:string,n:number)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const validDate=(v:unknown):v is string=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
export const validTime=(v:unknown):v is string=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(v) && validDate(v.slice(0,10)) && Number.isFinite(Date.parse(v));
