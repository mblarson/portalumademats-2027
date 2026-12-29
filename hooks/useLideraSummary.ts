import {useCallback,useEffect,useRef,useState} from 'react';

interface Summary {
  total:number;
  capital:number;
  interior:number;
  names:string[];
  top:{sector:string;count:number;names:string[]}|null;
}

// The authenticated workspace owns this cache. Leaving the session discards it.
export function useLideraSummary(visible:boolean){
  const [summary,setSummary]=useState<Summary>();
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState(false);
  const last=useRef(0);
  const current=useRef<AbortController | null>(null);
  const refresh=useCallback(async(force=true)=>{
    if(!force && (current.current || Date.now()-last.current<20000))return;
    current.current?.abort();
    const ctrl=new AbortController();
    current.current=ctrl;
    setBusy(true);
    setError(false);
    try {
      const response=await fetch('/api/admin-session/lidera-summary',{cache:'no-store',signal:ctrl.signal});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(!ctrl.signal.aborted){
        last.current=Date.now();
        setSummary(data);
      }
    }catch{
      if(!ctrl.signal.aborted){
        last.current=0;
        setSummary(undefined);
        setError(true);
      }
    }finally{
      if(current.current===ctrl){current.current=null;setBusy(false);}
    }
  },[]);
  useEffect(()=>{
    void refresh(false);
    return ()=>{current.current?.abort();current.current=null;};
  },[refresh]);
  useEffect(()=>{
    if(!visible)return;
    const check=()=>{if(!document.hidden)void refresh(false);};
    check();
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    return ()=>{
      window.removeEventListener('focus',check);
      document.removeEventListener('visibilitychange',check);
    };
  },[refresh,visible]);
  return {summary,busy,error,refresh};
}
