export type Reading={value:number;at:string};
export type Report={at:string;days:{date:string;visits:number}[];database:number;storage:number;readings:Record<string,Reading>};
export type Metric={key:string;name:string;unit:string;limit:number;advice:string;source:string;value?:number;percent?:number;previous?:Reading};
export const levels=['Normal','Atenção','Alto','Crítico','Limite atingido'];
export function severity(n:number){return n>=100?4:n>=95?3:n>=85?2:n>=70?1:0}
export const total=(d:Report['days'])=>d.reduce((sum,x)=>sum+x.visits,0);
export const providers: {name:string;plan:string;href:string;items:[string,string,string,number,string][]}[]=[
  {name:'Vercel',plan:'Hobby',href:'https://vercel.com/dashboard/usage',items:[
    ['transfer','Transferência','GB',100,'Reduza o peso dos vídeos e das imagens da página inicial.'],
    ['requests','Requisições CDN','',1000000,'Confira picos de acessos, robôs e arquivos requisitados repetidamente.'],
    ['origin','Transferência de origem','GB',10,'Verifique respostas grandes e o cache das páginas.'],
    ['functions','Execuções de funções','',1000000,'Revise chamadas repetidas às APIs.'],
    ['cpu','CPU ativa','h',4,'Identifique funções demoradas no painel da Vercel.']
  ]},
  {name:'Supabase',plan:'Free',href:'https://supabase.com/dashboard/org/ekjsosmrbxnvtvkpyicj/usage',items:[
    ['database','Banco de dados','MB',500,'Confira as maiores tabelas e faça backup antes de limpar dados.'],
    ['storage','Arquivos','MB',1000,'Evite novos vídeos pesados. O Admin limita novos anexos a 800 MB de uso total.'],
    ['egress','Tráfego sem cache','GB',5,'Prefira links externos para aulas longas e revise consultas grandes.'],
    ['cached','Tráfego com cache','GB',5,'Reduza o tamanho dos arquivos mais acessados.'],
    ['edge','Execuções Edge','',500000,'Revise a frequência das chamadas às funções do Supabase.'],
    ['mau','Usuários ativos mensais','',50000,'Confira os usuários ativos na organização.']
  ]}
];
export function metrics(report:Report){
  const visits=total(report.days);
  const estimates:Record<string,number>={transfer:visits*.005,requests:visits*60};
  return providers.map(p=>p.items.map(([key,name,unit,limit,advice]):Metric=>{
    const previous=report.readings[key];
    const fresh=previous && Date.parse(report.at)-Date.parse(previous.at)<86400000;
    const direct=key==='database'||key==='storage';
    const value=direct?report[key]/1e6:fresh?previous.value:estimates[key];
    const source=direct?'Medido':fresh?'Informado':value!=null?'Estimado':'Pendente';
    return {key,name,unit,limit,advice,source,value,previous,percent:value==null?undefined:value*100/limit};
  }));
}
