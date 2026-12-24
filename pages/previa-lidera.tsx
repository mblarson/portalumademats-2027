import React, {useState} from 'react';
import Head from 'next/head';
import {LideraView, type UserProfile} from '../components/LideraView';

const items = [
  ['Guia da liderança', 'Primeiros passos no setor', 'Conheça os responsáveis pelas congregações do seu setor e combine um canal para compartilhar a agenda e os pedidos de oração.'],
  ['Encontro de jovens', 'Planejamento e organização', 'Defina a data com a liderança local. Distribua as tarefas de recepção, louvor e comunicação e confirme a equipe antes do encontro.'],
  ['Equipe de apoio', 'Acolhimento e integração', 'Apresente os visitantes à equipe e reserve um momento ao final do encontro para ouvir sugestões.']
].map(([title,subtitle,comment],i)=>({id:String(i),title,subtitle,comment,
  materials: i===2 ? [] : [{name:title+' • Exemplo',link:'/material-exemplo.txt'}]}));

export default function Preview(){
  const [logged,setLogged] = useState(false);
  const [profile,setProfile] = useState<UserProfile | null>(null);
  const restart = () => {setLogged(false); setProfile(null); window.scrollTo(0,0)};
  return <>
    <Head><title>Lidera UMADEMATS • Demonstração</title><meta name="robots" content="noindex"/></Head>
    <LideraView demo stage={!logged?'login':profile?'library':'register'}
      name="Ana • Demonstração" profile={profile} items={items}
      onLogin={()=>{setLogged(true);window.scrollTo(0,0)}}
      onSave={data=>{setProfile(data);window.scrollTo(0,0)}}
      onBack={logged?restart:()=>window.location.assign('/')} onLogout={restart} onRetry={restart}/>
  </>;
}
