export const origins={
 id:'origens', seal:'Selo das Origens', next:'A Terra da Promessa',
 stages:[
  ['O princípio de tudo',[1,2],'Deus cria a luz, separa as águas e enche a terra de vida. No jardim do Éden, confia ao ser humano a tarefa de cultivar e guardar a terra.','jardim'],
  ['A queda da humanidade',[3,4,5],'Adão e Eva desobedecem a Deus e deixam o Éden. A violência alcança a família de Caim e Abel. As gerações se sucedem até o nascimento de Noé.','sementes'],
  ['O grande dilúvio',[6,7,8],'Em meio à violência da terra, Noé encontra graça diante de Deus. Sua família e os animais atravessam o dilúvio na arca até que as águas baixam.','chuva'],
  ['Uma nova aliança',[9,10],'Deus estabelece uma aliança com Noé e todos os seres vivos. O arco nas nuvens é o sinal da promessa. Dos filhos de Noé descendem muitas nações.','arco'],
  ['A Torre de Babel',[11],'Em Babel, o povo ergue uma torre para tornar seu nome famoso. Deus confunde as línguas e os dispersa. A genealogia de Sem nos conduz a Abrão.','babel']
 ].map(([title,numbers,context,reward])=>({
   title,context,reward,reference:'Gênesis '+numbers[0]+(numbers.length>1?'–'+numbers.at(-1):''),
   chapters:numbers.map(n=>'Gênesis '+n)
 }))
}
