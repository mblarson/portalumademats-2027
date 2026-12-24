import React, { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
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

  useEffect(() => {
    if (user && profile) fetchOrientations();
  }, [user, profile]);

  const checkUser = async () => {
    setNotice('');
    setIsCheckingProfile(true);
    try {
      const { data: { user: validatedUser }, error: authError } = await supabase.auth.getUser();

      if (authError || !validatedUser) {
        setUser(null);
        setProfile(null);
        return;
      }

      setUser(validatedUser);

      const { data: profileData, error } = await supabase
        .from('lidera_logins')
        .select('*')
        .eq('user_id', validatedUser.id)
        .maybeSingle();

      if (error) throw error;
      setProfile(profileData);
    } catch (e) {
      setNotice('Não foi possível verificar o seu perfil.');
      console.error("Erro ao verificar usuário:", e);
      setUser(null);
    } finally {
      setIsCheckingProfile(false);
    }
  };

  const fetchOrientations = async () => {
    setLoadError(false);
    setLoading(true);
    try {
      const { data: orientationsData, error: orientationsError } = await supabase
        .from('lidera_orientations')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (orientationsError) throw orientationsError;

      const orientationsWithMaterials = await Promise.all(
        (orientationsData || []).map(async (ori) => {
          const { data: materialsData, error } = await supabase
            .from('lidera_materials')
            .select('name, link')
            .eq('orientation_id', ori.id);
          if (error) throw error;
          return { ...ori, materials: materialsData || [] };
        })
      );

      setOrientations(orientationsWithMaterials);
    } catch (e) {
      setLoadError(true);
      console.error("Erro ao buscar orientações:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);

    localStorage.setItem('return_to_lidera', 'true');

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        skipBrowserRedirect: true
      }
    });

    if (!error && data.url) {
      (window.top ?? window).location.href = data.url;
    } else {
      localStorage.removeItem('return_to_lidera');
      setNotice(error?.message || 'Não foi possível conectar com o Google.');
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
        user_name: user.user_metadata.full_name,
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
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    window.location.reload();
  };


  return <LideraView
    stage={isCheckingProfile ? 'checking' : !user ? 'login' : !profile ? 'register' : 'library'}
    name={user?.user_metadata.full_name} profile={profile} notice={notice}
    saving={isSavingProfile} connecting={isLoggingIn}
    items={orientations} loading={loading} loadError={loadError}
    onLogin={handleGoogleLogin} onSave={handleSaveProfile} onLogout={handleLogout}
    onBack={onBack} onRetry={user ? fetchOrientations : checkUser}
  />;
};
