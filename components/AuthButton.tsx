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
      <div className="auth-session">
        <span style={{ fontSize: '0.9rem' }}>{user.email}</span>
        <button className="btn" onClick={handleLogout}>
          退出
        </button>
      </div>
    );
  }

  return (
    <div>
      {!showForm ? (
        <button className="btn btn-filled" onClick={() => setShowForm(true)}>
          邮箱登录
        </button>
      ) : (
        <form className="auth-form" onSubmit={handleLogin}>
          <input
            className="auth-input"
            type="email"
            placeholder="输入邮箱"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <div className="auth-actions">
            <button className="btn btn-filled" type="submit" disabled={loading}>
              {loading ? '发送中...' : '发送魔法链接'}
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => { setShowForm(false); setMessage(''); }}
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
