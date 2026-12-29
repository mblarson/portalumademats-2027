import {useEffect} from 'react'
import {prepareMobileCover} from '../lib/mobileCover'
import dynamic from 'next/dynamic'
import Head from 'next/head'
// Reuse the portal's registered OAuth callback before its Supabase client
// can consume a code issued for the game's separate PKCE session.
const Portal = dynamic(async()=>{
  if (['/lideraumademats','/'].includes(location.pathname) &&
      (new URLSearchParams(location.search).has('code') || new URLSearchParams(location.search).has('error'))) {
    try {
      const started=Number(sessionStorage.getItem('jb-oauth-start'))
      sessionStorage.removeItem('jb-oauth-start')
      if (started && Date.now()-started<30*60*1000 && localStorage.getItem('jb-portal-auth-code-verifier')) {
        location.replace('/jornadabiblica'+location.search+location.hash)
        return ()=>null
      }
    } catch { /* Storage disabled. Let the portal handle its own callback. */ }
  }
  if (/^\/lidera(?:umademats)?\/?$/.test(location.pathname)) return import('../components/LideraEntry')
  return import('../App')
},{ssr:false})
const description = 'Portal oficial da UMADEMATS 2027 • Jubileu de Ouro. Acesse o Lidera, a Jornada Bíblica, os jogos e a loja.'
const shareImage = `https://${process.env.PORTAL_PUBLIC_HOST}/umademats-whatsapp.png`

export default function Home(){
  useEffect(()=>{
    // Legacy views use Google fonts. The landing page uses local fonts.
    const fonts = document.createElement('link')
    fonts.rel = 'stylesheet'
    fonts.href = "https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Inter:wght@400;700;900&family=Merriweather:wght@300;400;700&family=Montserrat:wght@300;400;700;900&display=swap"
    document.head.appendChild(fonts)
    if (location.pathname === '/' && matchMedia('(max-width: 767px)').matches) prepareMobileCover()
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', {scope:'/',updateViaCache:'none'})
        .catch(()=>console.warn('Instalação do portal indisponível neste navegador.'))
    }
    return () => fonts.remove()
  },[])
  return <><Head><title>UMADEMATS - Portal</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"/>
    <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48 64x64"/>
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"/>
    <link rel="manifest" href="/manifest.webmanifest"/>
    <meta name="theme-color" content="#071b10"/>
    <meta name="mobile-web-app-capable" content="yes"/>
    <meta name="apple-mobile-web-app-capable" content="yes"/>
    <meta name="apple-mobile-web-app-title" content="UMADEMATS"/>
    <meta name="apple-mobile-web-app-status-bar-style" content="default"/>
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"/>
    <meta name="description" content={description}/>
    <meta property="og:type" content="website"/>
    <meta property="og:locale" content="pt_BR"/>
    <meta property="og:site_name" content="UMADEMATS"/>
    <meta property="og:title" content="UMADEMATS 2027 – Portal Oficial"/>
    <meta property="og:description" content={description}/>
    <meta property="og:image" content={shareImage}/>
    <meta property="og:image:type" content="image/png"/>
    <meta property="og:image:width" content="512"/>
    <meta property="og:image:height" content="512"/>
    <meta property="og:image:alt" content="Bem-vindo ao Portal UMADEMATS – Assembleia de Deus de Mato Grosso do Sul"/>
    <link rel="preconnect" href="https://qvsjlvdiuxuotlmdmtzr.supabase.co" crossOrigin="anonymous"/>
    <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/fonts/BowlbyOne-Regular.woff2"/>
  </Head><Portal/></>
}
