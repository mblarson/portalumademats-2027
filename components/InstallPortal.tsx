import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome:'accepted'|'dismissed'}>;
}

// Keep the prompt while the menu is closed. It can only be used once.
export function useInstallPortal(open:boolean) {
  const [prompt,setPrompt] = useState<InstallPrompt>();
  const [instructions,showInstructions] = useState(false);
  const [installed,setInstalled] = useState(false);
  const [ios,setIos] = useState(false);
  useEffect(()=>{
    const standalone = matchMedia('(display-mode: standalone)');
    const sync = () => setInstalled(standalone.matches || !!(navigator as Navigator & {standalone?:boolean}).standalone);
    sync();
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1));
    const available = (event:Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const complete = () => setInstalled(true);
    standalone.addEventListener('change',sync);
    window.addEventListener('beforeinstallprompt',available);
    window.addEventListener('appinstalled',complete);
    return ()=>{
      standalone.removeEventListener('change',sync);
      window.removeEventListener('beforeinstallprompt',available);
      window.removeEventListener('appinstalled',complete);
    };
  },[]);
  useEffect(()=>{if(!open) showInstructions(false)},[open]);
  if(installed || !open) return null;
  async function install() {
    if(!prompt) return showInstructions(value=>!value);
    setPrompt(undefined);
    try {
      await prompt.prompt();
      if((await prompt.userChoice).outcome==='accepted') setInstalled(true);
    } catch {showInstructions(true)}
  }
  return <div className="portal-install">
    <button onClick={install} aria-expanded={instructions}><Download size={18}/> Instalar app</button>
    {instructions && <p role="status">{ios
      ? 'No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. Se aparecer a opção “Abrir como App”, mantenha-a ativada e toque em Adicionar.'
      : 'No Chrome, abra o menu ⋮ e escolha “Adicionar à tela inicial” ou “Instalar aplicativo”. Se estiver no Instagram ou WhatsApp, abra o link no navegador primeiro.'}</p>}
  </div>
}
