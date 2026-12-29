import {SUPABASE_URL} from './supabaseClient';

export const filePrefix=SUPABASE_URL+'/functions/v1/lidera-arquivo?file=';
const types:Record<string,string>={
  'image/jpeg':'jpg','image/webp':'webp','image/png':'png',
  'application/pdf':'pdf','video/mp4':'mp4','video/webm':'webm'
};
export const accepted=Object.keys(types).join(',');
export const mb=(bytes:number)=>bytes>0 && bytes<10000 ? Math.ceil(bytes/1000)+' KB' : (bytes/1000000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' MB';
export async function materialRequest(body:object){
  const response=await fetch('/api/admin-session/material',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  if(response.status===401)throw Error('Sessão expirada. Entre no Admin novamente.');
  if(response.status===409)throw Error('A lista foi alterada. Confira a ordem atual e tente novamente.');
  if(response.status===413)throw Error('Espaço insuficiente. Reduza o arquivo ou use um link.');
  if(!response.ok)throw Error('Não foi possível concluir. Confira a conexão e tente novamente.');
  return response.json();
}
export function validate(file:File){
  if(!types[file.type])throw Error('Formato não aceito. Use MP4, WebM, PDF, JPG, PNG ou WebP.');
  if(!file.size || file.size>50000000)throw Error('O arquivo deve ter conteúdo e no máximo 50 MB.');
}
async function optimize(file:File){
  if(!file.type.startsWith('image/')||file.size<400000||!window.createImageBitmap)return file;
  try{
    const img=await createImageBitmap(file);
    const ratio=Math.min(1,2400/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.width*ratio));
    canvas.height=Math.max(1,Math.round(img.height*ratio));
    canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height);
    img.close();
    const result=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/webp',.89));
    return result?.type==='image/webp' && result.size<file.size?result:file;
  }catch{return file}
}

export async function uploadFile(file:File,progress:(n:number)=>void,signal:AbortSignal){
  validate(file);
  const [blob,{Upload}]=await Promise.all([optimize(file),import('tus-js-client')]);
  signal.throwIfAborted();
  const {path,link,token}=await materialRequest({extension:types[blob.type],bytes:blob.size});
  signal.throwIfAborted();
  await new Promise<void>((resolve,reject)=>{
    const upload=new Upload(blob,{
      endpoint:SUPABASE_URL.replace('.supabase.co','.storage.supabase.co')+'/storage/v1/upload/resumable/sign',
      headers:{'x-signature':token},chunkSize:6*1024*1024,uploadDataDuringCreation:true,
      storeFingerprintForResuming:false,retryDelays:[0,1500,4000,8000],
      metadata:{bucketName:'lidera-files',objectName:path,contentType:blob.type,cacheControl:'3600'},
      onProgress:(done,total)=>progress(Math.floor(100*done/total)),
      onError:()=>reject(Error('Falha no envio. Verifique a conexão e tente salvar novamente.')),
      onSuccess:()=>resolve()
    });
    signal.addEventListener('abort',()=>{void upload.abort();reject(Error('Envio cancelado.'))},{once:true});
    upload.start();
  });
  return link as string;
}
