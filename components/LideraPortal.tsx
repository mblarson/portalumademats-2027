import React, { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { publishedOrientations } from '../lib/lideraMaterials';
import { supabase } from '../lib/supabaseClient';
import { LideraView, type Orientation, type UserProfile } from './LideraView';

export const LideraPortal: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  // Auth & Onboarding States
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

  const firstCatalog = React.useRef<ReturnType<typeof publishedOrientations> | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!user || !profile) return;
    // Keep the current lesson mounted during refreshes, including offline retries.
    let disposed = false;
    let pending = false;
    let lastRefresh = 0;
    const refresh = async (initial = false) => {
      if (pending || (!initial && (document.hidden || Date.now() - lastRefresh < 3000))) return;
      pending = true;
      if (initial) setLoading(true);
      try {
        const request = firstCatalog.current ?? publishedOrientations();
        firstCatalog.current = null;
        const catalog = await request;
        if (!disposed) {
          if (catalog === null) {
            setOrientations([]);
            setProfile(null);
            return;
          }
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
  }, [user, profile, retry]);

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
      const {data:{session}} = await supabase.auth.getSession();
      if (!session) {
        if (callback) setNotice('Sessão inválida. Entre novamente com o Google.');
        setUser(null);
        setProfile(null);
        return;
      }

      // RLS limits this read to the caller. Never use the result before getUser
      // validates the account and confirms the same ID as the session.
      const id = session.user.id;
      // The endpoint authenticates independently. Use its response only once
      // the local user and profile checks below have both succeeded.
      const catalog = publishedOrientations(session.access_token);
      void catalog.catch(() => {}); // A failed profile check can discard this promise.
      const [{data:{user:validatedUser},error:authError}, {data:profileData,error}] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from('lidera_logins').select('tipo_localidade,setor,congregacao,cidade')
          .eq('user_id',id).maybeSingle()
      ]);
      if (authError || !validatedUser || validatedUser.id !== id ||
          !(validatedUser.app_metadata?.provider === 'google' || validatedUser.app_metadata?.providers?.includes('google'))) {
        if (callback) setNotice('Sessão inválida. Entre novamente com o Google.');
        setUser(null);
        setProfile(null);
        return;
      }
      if (error) throw error;
      firstCatalog.current = profileData ? catalog : null;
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
    await supabase.auth.signOut({scope:'local'});
    setUser(null);
    setProfile(null);
    window.location.reload();
  };


  return <LideraView
    stage={isCheckingProfile ? 'checking' : !user ? 'login' : !profile ? 'register' : 'library'}
    name={user?.user_metadata.full_name || user?.user_metadata.name || user?.email} profile={profile} notice={notice}
    saving={isSavingProfile} connecting={isLoggingIn}
    items={orientations} loading={loading} loadError={loadError}
    onLogin={handleGoogleLogin} onSave={handleSaveProfile} onLogout={handleLogout}
    onBack={onBack} onRetry={user && profile ? ()=>setRetry(n=>n+1) : checkUser}
  />;
};
