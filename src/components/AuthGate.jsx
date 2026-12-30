import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const SAVED_EMAIL_KEY = 'savecode_saved_email';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [allowed, setAllowed] = useState(null);
  const [loading, setLoading] = useState(true);

  const [savedEmail, setSavedEmail] = useState(
    () => localStorage.getItem(SAVED_EMAIL_KEY) || ''
  );
  const [email, setEmail] = useState(savedEmail);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checkAccess = async (currentSession) => {
    if (!currentSession) {
      setAllowed(false);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('allowed_emails')
      .select('email')
      .eq('email', currentSession.user.email.toLowerCase())
      .maybeSingle();

    setAllowed(Boolean(data));
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      checkAccess(session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      checkAccess(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const targetEmail = (savedEmail || email).trim().toLowerCase();
    if (!targetEmail) {
      setError('Vui lòng nhập email.');
      return;
    }
    if (pin.length !== 6) {
      setError('Mã PIN phải đủ 6 số.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: targetEmail,
      password: pin,
    });
    setSubmitting(false);

    if (signInError) {
      setError('Sai email hoặc mã PIN 6 số.');
      setPin('');
      return;
    }

    // Ghi nhớ email trên thiết bị này cho những lần sau
    localStorage.setItem(SAVED_EMAIL_KEY, targetEmail);
    setSavedEmail(targetEmail);
    setPin('');
  };

  const handleSwitchEmail = () => {
    localStorage.removeItem(SAVED_EMAIL_KEY);
    setSavedEmail('');
    setEmail('');
    setPin('');
    setError('');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
        Đang kiểm tra quyền truy cập...
      </div>
    );
  }

  // Chưa đăng nhập: Lần đầu hỏi Email + PIN, các lần sau chỉ hỏi PIN 6 số
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4"
        >
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold">Mở khóa Kho Code</h1>
            {savedEmail && (
              <p className="text-xs text-slate-400">
                Thiết bị đã ghi nhớ: <span className="text-slate-200">{savedEmail}</span>
              </p>
            )}
          </div>

          {!savedEmail && (
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email được phép..."
              className="w-full px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
            />
          )}

          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            required
            autoFocus={Boolean(savedEmail)}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Nhập mã PIN 6 số"
            className="w-full px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-center text-lg tracking-[0.5em] font-mono focus:outline-none focus:border-indigo-500"
          />

          {error && <p className="text-xs text-red-400 text-center">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-medium text-sm"
          >
            {submitting ? 'Đang kiểm tra...' : 'Vào Kho Code'}
          </button>

          {savedEmail && (
            <button
              type="button"
              onClick={handleSwitchEmail}
              className="w-full text-xs text-slate-400 hover:text-slate-200"
            >
              Đổi email khác
            </button>
          )}
        </form>
      </div>
    );
  }

  // Đã đăng nhập nhưng email KHÔNG nằm trong allowed_emails
  if (!allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <div className="max-w-sm text-center bg-slate-900 p-6 rounded-xl border border-red-900/60 space-y-3">
          <h1 className="text-xl font-bold text-red-400">403 — Bị cấm truy cập</h1>
          <p className="text-sm text-slate-300">
            Email <strong>{session.user.email}</strong> không có quyền truy cập vào trang này.
          </p>
          <button
            onClick={() => supabase.auth.signOut()}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
          >
            Đăng xuất
          </button>
        </div>
      </div>
    );
  }

  return children;
}
