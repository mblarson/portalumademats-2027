export function localStore(id,warn){
 const key='jornada:v2:'+id
 return {key,
  load(){try{return JSON.parse(localStorage.getItem(key))}catch{warn()}},
  save(value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{warn()}}
 }
}
