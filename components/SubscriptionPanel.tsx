'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';
import { CATEGORY_ORDER } from '@/lib/briefing';

interface SubscriptionPanelProps {
  onPreferencesChange?: (categories: string[]) => void;
}

export default function SubscriptionPanel({ onPreferencesChange }: SubscriptionPanelProps) {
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
        const next = user.user_metadata.subscribedCategories || [];
        setSubscribed(next);
        setDigestEnabled(!!user.user_metadata.digestEnabled);
        onPreferencesChange?.(next);
      }
    };
    load();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u?.user_metadata) {
        const next = u.user_metadata.subscribedCategories || [];
        setSubscribed(next);
        setDigestEnabled(!!u.user_metadata.digestEnabled);
        onPreferencesChange?.(next);
      } else {
        setSubscribed([]);
        setDigestEnabled(false);
        onPreferencesChange?.([]);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase, onPreferencesChange]);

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
      onPreferencesChange?.(subscribed);
    }
    setLoading(false);
  };

  if (!user) return null;

  return (
    <section className="subscription-panel">
      <button className="subscription-toggle" onClick={() => setOpen(!open)}>
        {open ? '▼' : '▶'} 订阅设置
      </button>

      {open && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ fontSize: '0.9rem', margin: '0 0 0.75rem', opacity: 0.85 }}>
            选择关注的方向（登录后保存到你的账户）。保存后首页默认只显示这些方向。日报偏好已记录，邮件发送功能将后续接入。
          </p>

          <div className="chip-row" style={{ marginBottom: '1rem' }}>
            {CATEGORY_ORDER.map((cat) => (
              <label
                key={cat}
                className={`subscription-chip ${subscribed.includes(cat) ? 'subscription-chip-active' : ''}`}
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

          <button className="btn btn-filled" onClick={save} disabled={loading}>
            {loading ? '保存中...' : '保存订阅'}
          </button>

          {message && <p style={{ fontSize: '0.85rem', margin: '0.75rem 0 0' }}>{message}</p>}
        </div>
      )}
    </section>
  );
}
