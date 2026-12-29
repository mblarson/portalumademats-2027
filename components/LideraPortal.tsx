import React, { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { publishedOrientations } from '../lib/lideraMaterials';
import { supabase } from '../lib/supabaseClient';
import { LideraView, type Orientation, type UserProfile } from './LideraView';

export const LideraPortal: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  // Auth & Onboarding States
  const [guest, setGuest] = useState(false);
  const [user, setUser] = useState<User>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notice, setNotice] = useState('');
  const [isCheckingProfile, setIsCheckingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [orientations, setOrientations] = useState<Orientation[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (guest || !user || !profile) return;
    // Password access already received a temporary catalog. Only Google sessions refresh.
    // Keep the current lesson mounted during refreshes, including offline retries.
    let disposed = false;
    let pending = false;
    let lastRefresh = 0;
    const refresh = async (initial = false) => {
      if (pending || (!initial && (document.hidden || Date.now() - lastRefresh < 3000))) return;
      pending = true;
      if (initial) setLoading(true);
      try {
        const catalog = await publishedOrientations();
        if (!disposed) {
          setOrientations(catalog);
          setLoadError(false);
          lastRefresh = Date.now();
        }
      } catch {
        if (!disposed && initial) setLoadError(true);
      } finally {
        pending = false;
        if (!disposed) setLoading(false);
      }
    };
    // Password login already returned the catalog.
    void refresh(true);
    const resume = () => void refresh();
    const reconnect = () => { lastRefresh = 0; resume(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('online', reconnect);
    window.addEventListener('pageshow', resume);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('online', reconnect);
      window.removeEventListener('pageshow', resume);
    };
  }, [guest, user, profile, retry]);

  const checkUser = async () => {
    setNotice('');
    setIsCheckingProfile(true);
    try {
      const url = new URL(window.location.href);
      const callback = url.searchParams.has('code') || url.searchParams.has('error') ||
        /(?:^#|&)(?:error|access_token)=/.test(url.hash);
      // Wait for the SDK to exchange the PKCE code before checking the profile.
      const { error: initError } = await supabase.auth.initialize();
      if (callback) {
        window.history.replaceState(window.history.state, '', '/lideraumademats');
        if (initError || url.searchParams.has('error') || url.hash.includes('error=')) {
          setNotice('Não foi possível concluir o login. Entre novamente no mesmo navegador.');
          return;
        }
      }
      const { data: { user: validatedUser }, error: authError } = await supabase.auth.getUser();

      if (authError || !validatedUser) {
        if (callback) setNotice('Sessão inválida. Entre novamente com o Google.');
        setUser(null);
        setProfile(null);
        return;
      }



      const { data: profileData, error } = await supabase
        .from('lidera_logins')
        .select('*')
        .eq('user_id', validatedUser.id)
        .maybeSingle();

      if (error) throw error;
      setUser(validatedUser);
      setProfile(profileData);
    } catch (e) {
      setNotice('Não foi possível verificar o seu perfil.');
      console.error("Erro ao verificar usuário:", e);
      setUser(null);
    } finally {
      setIsCheckingProfile(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);

    setNotice('');
    try {
      localStorage.removeItem('return_to_bible');
      sessionStorage.removeItem('jb-oauth-start');
      localStorage.setItem('return_to_lidera', 'true');
      const {data,error} = await supabase.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:new URL('/lideraumademats', window.location.origin).href,  skipBrowserRedirect:true}
      });
      if (error || !data.url) throw error;
      (window.top ?? window).location.href = data.url;
    } catch {
      localStorage.removeItem('return_to_lidera');
      setNotice('Não foi possível conectar com o Google.');
      setIsLoggingIn(false);
    }
  };

  const handlePassword = async (password: string) => {
    setNotice('');
    const response = await fetch('/api/lidera', {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})
    });
    if (response.status === 403) throw new Error('Senha incorreta.');
    if (response.status === 429) throw new Error("Muitas tentativas. Aguarde um minuto.");
    if (response.status === 503) throw new Error('Serviço temporariamente indisponível. Tente novamente.');
    if (!response.ok) throw new Error('Não foi possível carregar as orientações. Tente novamente.');
    setOrientations(await response.json());
    setLoadError(false);
    setLoading(false);
    setGuest(true);
  };

  const handleSaveProfile = async (details: UserProfile) => {
    if (!user) return;

    setNotice('');
    setIsSavingProfile(true);
    try {
      const newProfile = {
        user_id: user.id,
        user_name: user.user_metadata.full_name || user.user_metadata.name || user.email,
        email: user.email,
        ...details
      };

      const { error } = await supabase.from('lidera_logins').insert(newProfile);
      if (error) throw error;

      setProfile(details);
    } catch (e: any) {
      setNotice('Não foi possível salvar o perfil. Tente novamente.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    if (guest) {
      setGuest(false);
      setOrientations([]);
      setLoading(true);
      return;
    }
    await supabase.auth.signOut({scope:'local'});
    setUser(null);
    setProfile(null);
    window.location.reload();
  };


  return <LideraView
    stage={guest ? 'library' : isCheckingProfile ? 'checking' : !user ? 'login' : !profile ? 'register' : 'library'}
    name={user?.user_metadata.full_name || user?.user_metadata.name || user?.email} profile={profile} notice={notice}
    saving={isSavingProfile} connecting={isLoggingIn}
    items={orientations} loading={loading} loadError={loadError}
    onPassword={handlePassword} onLogin={handleGoogleLogin} onSave={handleSaveProfile} onLogout={handleLogout}
    onBack={onBack} onRetry={user && profile ? ()=>setRetry(n=>n+1) : checkUser}
  />;
};
