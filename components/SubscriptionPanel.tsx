'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

const CATEGORIES = ['AI一手', '国际通讯社', '中国官方', '投资市场', '科技开发者'];

export default function SubscriptionPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [subscribed, setSubscribed] = useState<string[]>([]);
  const [digestEnabled, setDigestEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user?.user_metadata) {
        setSubscribed(user.user_metadata.subscribedCategories || []);
        setDigestEnabled(!!user.user_metadata.digestEnabled);
      }
    };
    load();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u?.user_metadata) {
        setSubscribed(u.user_metadata.subscribedCategories || []);
        setDigestEnabled(!!u.user_metadata.digestEnabled);
      } else {
        setSubscribed([]);
        setDigestEnabled(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const toggleCategory = (cat: string) => {
    setSubscribed((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const save = async () => {
    if (!user) return;
    setLoading(true);
    setMessage('');

    const { error } = await supabase.auth.updateUser({
      data: {
        subscribedCategories: subscribed,
        digestEnabled,
      },
    });

    if (error) {
      setMessage(`保存失败：${error.message}`);
    } else {
      setMessage('订阅偏好已保存');
    }
    setLoading(false);
  };

  if (!user) return null;

  return (
    <section style={{ margin: '1.5rem 0', padding: '1rem', border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          background: 'none',
          border: 'none',
          fontSize: '1rem',
          fontWeight: 500,
          cursor: 'pointer',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        {open ? '▼' : '▶'} 订阅设置
      </button>

      {open && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ fontSize: '0.9rem', margin: '0 0 0.75rem', opacity: 0.85 }}>
            选择关注的方向（登录后保存到你的账户）。日报偏好已记录，邮件发送功能将后续接入。
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            {CATEGORIES.map((cat) => (
              <label
                key={cat}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.4rem 0.75rem',
                  borderRadius: '16px',
                  border: '1px solid #aaa',
                  background: subscribed.includes(cat) ? 'var(--md-sys-color-primary-container)' : 'transparent',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={subscribed.includes(cat)}
                  onChange={() => toggleCategory(cat)}
                  style={{ margin: 0 }}
                />
                {cat}
              </label>
            ))}
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={digestEnabled}
              onChange={(e) => setDigestEnabled(e.target.checked)}
            />
            启用每日摘要（偏好已保存，邮件发送即将上线）
          </label>

          <button
            onClick={save}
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
            {loading ? '保存中...' : '保存订阅'}
          </button>

          {message && <p style={{ fontSize: '0.85rem', margin: '0.75rem 0 0' }}>{message}</p>}
        </div>
      )}
    </section>
  );
}
