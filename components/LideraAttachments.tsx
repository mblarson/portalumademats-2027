import React,{useEffect,useState} from 'react';
import {Upload,Link2,Trash2,ArrowUp,ArrowDown} from 'lucide-react';
import {accepted,filePrefix,materialRequest,mb,validate} from '../lib/lideraUpload';

export type Material={name:string;link:string;file?:File};
export function LideraAttachments({items,change}:{items:Material[];change:(items:Material[])=>void}){
  const [error,setError]=useState('');
  const [available,setAvailable]=useState<number>();
  useEffect(()=>{materialRequest({}).then(r=>setAvailable(r.available)).catch(()=>setError('Não foi possível consultar o espaço disponível.'))},[]);
  const size=items.reduce((n,m)=>n+(m.file?.size||0),0);
  function select(e:React.ChangeEvent<HTMLInputElement>){
    const files=Array.from(e.target.files||[]);
    e.target.value='';
    setError('');
    try {
      files.forEach(validate);
      change([...items,...files.map(file=>({name:file.name.replace(/\.[^.]+$/,'')||file.name,file,link:''}))]);
    }catch(e){setError((e as Error).message)}
  }
  async function openMaterial(material:Material){
    const tab=window.open('about:blank','_blank');
    if(!tab)return setError('Permita abrir uma nova aba para visualizar o anexo.');
    tab.opener=null;
    try{
      if(material.file){
        const url=URL.createObjectURL(material.file);
        tab.location.replace(url);
        setTimeout(()=>URL.revokeObjectURL(url),600000);
      }else{
        const {url}=await materialRequest({preview:material.link});
        tab.location.replace(url);
      }
    }catch{
      tab.close();
      setError('Não foi possível abrir o anexo. Confira a sessão e tente novamente.');
    }
  }
  function move(i:number,j:number){
    const next=items.slice();
    [next[i],next[j]]=[next[j],next[i]];
    change(next);
  }
  return <section className="ld-files">
    <h4>Aulas e materiais</h4>
    <p>Vídeos MP4 ou WebM, PDF e imagens JPG, PNG ou WebP. Até 50 MB por arquivo. O envio começa ao salvar.</p>
    <div className="ld-add">
      <label><Upload size={17}/> Anexar arquivos<input type="file" multiple accept={accepted} onChange={select}/></label>
      <button type="button" onClick={()=>change([...items,{name:'',link:''}])}><Link2 size={17}/> Adicionar link</button>
    </div>
    {available!=null&&<p>Disponível para anexos: {mb(available)}{size>0?' • Selecionado: '+mb(size):''}</p>}
    {error&&<p role="alert">{error}</p>}
    {items.map((m,i)=>{
      const attached=m.file||m.link?.startsWith(filePrefix);
      const update=(patch:Partial<Material>)=>change(items.map((item,j)=>j===i?{...item,...patch}:item));
      return <div className="ld-file" key={i}>
        <div><strong>{i+1}</strong>
          <input aria-label={'Nome do material '+(i+1)} placeholder="Nome da aula ou do material" value={m.name} onChange={e=>update({name:e.target.value})}/>
          <button disabled={i===0} onClick={()=>move(i,i-1)} aria-label="Mover para cima"><ArrowUp size={17}/></button>
          <button disabled={i===items.length-1} onClick={()=>move(i,i+1)} aria-label="Mover para baixo"><ArrowDown size={17}/></button>
          <button aria-label={'Remover '+m.name} onClick={()=>change(items.filter((_,j)=>i!==j))}><Trash2 size={17}/></button>
        </div>
        {attached?<p>{m.file?m.file.name+' • '+mb(m.file.size):m.link.split('.').pop()?.toUpperCase()+' • Anexado'} <button className="underline" type="button" onClick={()=>openMaterial(m)}>Visualizar</button></p>:
          <input aria-label={'Link '+(i+1)} placeholder="https://" type="url" value={m.link} onChange={e=>update({link:e.target.value})}/>}
      </div>
    })}
  </section>
}
