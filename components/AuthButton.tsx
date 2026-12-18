'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

export default function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setMessage(`发送失败：${error.message}`);
    } else {
      setMessage('魔法链接已发送到你的邮箱，请查收并点击链接登录。');
      setEmail('');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMessage('');
  };

  if (user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.9rem' }}>{user.email}</span>
        <button
          onClick={handleLogout}
          style={{
            padding: '0.4rem 0.8rem',
            borderRadius: '20px',
            border: '1px solid var(--md-sys-color-outline)',
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          退出
        </button>
      </div>
    );
  }

  return (
    <div>
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            border: '1px solid var(--md-sys-color-primary)',
            background: 'var(--md-sys-color-primary)',
            color: 'var(--md-sys-color-on-primary)',
            cursor: 'pointer',
          }}
        >
          邮箱登录
        </button>
      ) : (
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '320px' }}>
          <input
            type="email"
            placeholder="输入邮箱"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              padding: '0.5rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid #ccc',
              fontSize: '1rem',
              background: 'var(--md-sys-color-surface)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          />
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                border: 'none',
                background: 'var(--md-sys-color-primary)',
                color: 'var(--md-sys-color-on-primary)',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? '发送中...' : '发送魔法链接'}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setMessage(''); }}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                border: '1px solid #aaa',
                background: 'transparent',
                cursor: 'pointer',
              }}
            >
              取消
            </button>
          </div>
          {message && <p style={{ fontSize: '0.85rem', margin: 0 }}>{message}</p>}
        </form>
      )}
    </div>
  );
}
