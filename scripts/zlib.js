import * as z from 'fflate'
export const constants={Z_DEFAULT_COMPRESSION:-1,Z_BEST_COMPRESSION:9,Z_BEST_SPEED:1}
export const gzipSync=(a,o)=>Buffer.from(z.gzipSync(a,{level:o?.level>=0?o.level:6}))
export const gunzipSync=(a,o)=>{let size=new DataView(a.buffer,a.byteOffset,a.byteLength).getUint32(a.length-4,true);if(size>8*1024*1024)throw Error('解压结果超出限制'); return Buffer.from(z.gunzipSync(a,{out:new Uint8Array(size)}))}
