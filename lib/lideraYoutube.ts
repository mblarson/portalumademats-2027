type Source = {link:string; embed:string; channelPath?:string};
const channelId = /^UC[\w-]{22}$/;
const videoId = /^[\w-]{11}$/;
const player = 'https://www.youtube-nocookie.com/embed/';

export function youtubeSource(input:string): Source | undefined {
  const value = input?.trim();
  if (!value) return;
  let url:URL;
  try {
    url = new URL(value.startsWith('@') ? 'https://www.youtube.com/'+value :
      /^https?:\/\//i.test(value) ? value : 'https://'+value);
  } catch { return; }
  if (url.username || url.password || url.port) return;
  const host=url.hostname.replace(/^(www|m|music)\./,'');
  if (!['youtube.com','youtube-nocookie.com','youtu.be'].includes(host)) return;
  const [kind,id='']=url.pathname.slice(1).split('/');
  const video=host==='youtu.be'?kind:kind==='watch'?url.searchParams.get('v'):
    ['shorts','embed','live','v'].includes(kind)?id:null;
  if (video && videoId.test(video)) {
    const time=url.searchParams.get('start') || url.searchParams.get('t') || '';
    const parts=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time);
    const start=parts?Number(parts[1]||0)*3600+Number(parts[2]||0)*60+Number(parts[3]||0):0;
    return {link:url.href,embed:player+video+'?playsinline=1'+(start && Number.isSafeInteger(start)?'&start='+start:'')};
  }
  if (host!=='youtube.com') return;
  const list=url.searchParams.get('list');
  if ((kind==='playlist'||kind==='embed') && list && /^[\w-]{10,100}$/.test(list))
    return {link:url.href,embed:player+'videoseries?playsinline=1&list='+list};
  if (kind==='channel' && channelId.test(id||''))
    return {link:'https://www.youtube.com/channel/'+id,embed:player+'videoseries?playsinline=1&list=UU'+id.slice(2)};
  let alias:string;
  try {alias=decodeURIComponent(kind.startsWith('@')?kind.slice(1):['c','user'].includes(kind)?id||'':'');}
  catch {return;}
  if (!/^[\p{L}\p{M}\p{N}_.-]{1,100}$/u.test(alias) || /^\.+$/.test(alias)) return;
  const channelPath=(kind.startsWith('@')?'@':kind+'/')+encodeURIComponent(alias);
  return {link:'https://www.youtube.com/'+channelPath,embed:'',channelPath};
}

export async function resolveYoutube(input:string,signal?:AbortSignal) {
  const source=youtubeSource(input);
  if (source?.embed) return source;
  if (!source?.channelPath) throw Error('Confira o link do vídeo, da playlist ou do canal do YouTube.');
  const response=await fetch('/api/admin-session/youtube',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({link:source.link}),signal});
  const channel=response.ok?youtubeSource((await response.json()).link):undefined;
  if(!channel?.embed) throw Error('Não foi possível localizar o canal. Use o link youtube.com/channel/UC… ou cole o link do vídeo.');
  return channel;
}

// Keep the original file URL intact for Storage and the Admin. A companion
// YouTube row follows it in the existing ordered material list.
const marker='#lidera-video';
type Row={name:string;link:string;youtube?:string};
export function groupLessons(rows:Row[]) {
  const result:Row[]=[];
  for (const row of rows) {
    const previous=result[result.length-1];
    if(previous && !previous.youtube && row.link?.endsWith(marker) && youtubeSource(row.link)?.embed){
      previous.youtube=row.link.slice(0,-marker.length);
    } else result.push({...row});
  }
  return result;
}
export function videoRow(name:string,link:string) {
  return {name,link:link.split('#')[0]+marker};
}
