// Use the verified Google account's stable Supabase subject, never editable profile data.
const reviewer='6340b815f255db9cc7e8eb5bcd9e682995a33c14cd970d92c2eaaf459ab65128'
export async function canExplore(subject){
 if(!subject||!globalThis.crypto?.subtle)return false
 const bytes=new TextEncoder().encode('jornada:explore:'+subject)
 const hash=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===reviewer
}
