import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const SAVED_EMAIL_KEY = 'savecode_saved_email';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [allowed, setAllowed] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [accessError, setAccessError] = useState(false);

  const [savedEmail, setSavedEmail] = useState(
    () => localStorage.getItem(SAVED_EMAIL_KEY) || ''
  );
  const [email, setEmail] = useState(savedEmail);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setAuthError(true);
      setAuthReady(true);
      return undefined;
    }

    let active = true;
    let authEventReceived = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      setSession(session);
      setAllowed(null);
      setAccessError(false);
      setAuthReady(true);
      setAuthError(false);
    });

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active || authEventReceived) return;
        if (sessionError) throw sessionError;
        setSession(data.session);
        setAllowed(null);
        setAccessError(false);
        setAuthReady(true);
      })
      .catch(() => {
        if (!active || authEventReceived) return;
        setAuthError(true);
        setAuthReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !supabase) return undefined;
    if (!session) {
      setAllowed(false);
      setAccessError(false);
      return undefined;
    }

    let active = true;
    const emailAddress = session.user.email?.trim().toLowerCase();
    setAllowed(null);
    setAccessError(false);

    if (!emailAddress) {
      setAllowed(false);
      return () => {
        active = false;
      };
    }

    const checkAccess = async () => {
      try {
        const { data, error: queryError } = await supabase
          .from('allowed_emails')
          .select('email')
          .eq('email', emailAddress)
          .maybeSingle();

        if (queryError) throw queryError;
        if (active) setAllowed(Boolean(data));
      } catch {
        if (active) setAccessError(true);
      }
    };

    checkAccess();
    return () => {
      active = false;
    };
  }, [authReady, session]);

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
    let signInError;
    try {
      ({ error: signInError } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password: pin,
      }));
    } catch {
      setError('Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.');
      setPin('');
      return;
    } finally {
      setSubmitting(false);
    }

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

  if (!authReady || (session && allowed === null && !accessError)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
        Đang kiểm tra quyền truy cập...
      </div>
    );
  }

  if (authError || accessError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <div className="max-w-sm text-center bg-slate-900 p-6 rounded-xl border border-red-900/60 space-y-3">
          <h1 className="text-xl font-bold text-red-400">Không thể kiểm tra quyền truy cập</h1>
          <p className="text-sm text-slate-300">
            Vui lòng kiểm tra kết nối, cấu hình Supabase và quyền đọc bảng allowed_emails, sau đó thử lại.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
          >
            Thử lại
          </button>
        </div>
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
            Email <strong>{session.user.email || 'không xác định'}</strong> không có quyền
            truy cập vào trang này.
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
