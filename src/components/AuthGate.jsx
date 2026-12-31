import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import PinCodeInput from './PinCodeInput';

const SAVED_EMAIL_KEY = 'savecode_saved_email';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [allowed, setAllowed] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [accessError, setAccessError] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const authUserId = useRef(null);

  const [savedEmail, setSavedEmail] = useState(
    () => localStorage.getItem(SAVED_EMAIL_KEY) || ''
  );
  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState('');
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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      authEventReceived = true;
      const nextUserId = nextSession?.user?.id ?? null;
      if (
        event === 'SIGNED_OUT' ||
        (authUserId.current && nextUserId && authUserId.current !== nextUserId)
      ) {
        setUnlocked(false);
      }
      authUserId.current = nextUserId;
      setSession(nextSession);
      setAllowed(null);
      setAccessError(false);
      setAuthReady(true);
      setAuthError(false);
    });

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active || authEventReceived) return;
        if (sessionError) throw sessionError;
        authUserId.current = data.session?.user?.id ?? null;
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
    if (!password) {
      setError('Vui lòng nhập mật khẩu đăng nhập.');
      return;
    }

    setSubmitting(true);
    let signInError;
    try {
      ({ error: signInError } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password,
      }));
    } catch {
      setError('Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.');
      setPassword('');
      return;
    } finally {
      setSubmitting(false);
    }

    if (signInError) {
      setError('Sai email hoặc mật khẩu đăng nhập.');
      setPassword('');
      return;
    }

    // Ghi nhớ email trên thiết bị này cho những lần sau
    localStorage.setItem(SAVED_EMAIL_KEY, targetEmail);
    setSavedEmail(targetEmail);
    setPassword('');
  };

  const handleSwitchEmail = () => {
    localStorage.removeItem(SAVED_EMAIL_KEY);
    setSavedEmail('');
    setEmail('');
    setPassword('');
    setError('');
  };

  const verifyVaultPin = async (pin) => {
    const { data, error: rpcError } = await supabase.rpc('verify_vault_pin', {
      input_pin: pin,
    });

    if (rpcError) {
      console.error('Supabase PIN verification failed:', rpcError);
      if (['PGRST202', '42883', '55000'].includes(rpcError.code)) {
        throw new Error(
          'Chưa cấu hình PIN trên Supabase. Hãy chạy hướng dẫn trong supabase/secure_vault_pin.sql.'
        );
      }
      if (rpcError.code === '42501') {
        throw new Error('Tài khoản này không được phép xác minh PIN.');
      }
      if (rpcError.code === 'P0001') {
        throw new Error('Nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.');
      }
      throw new Error('Không thể xác minh PIN với Supabase. Vui lòng thử lại.');
    }

    if (typeof data !== 'boolean') {
      throw new Error('Supabase trả về kết quả xác minh PIN không hợp lệ.');
    }
    return data;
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

  // Đăng nhập bằng tài khoản web trước khi yêu cầu PIN mở khoá riêng.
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
            required
            autoComplete="current-password"
            autoFocus={Boolean(savedEmail)}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu đăng nhập email"
            className="w-full px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
          />

          {error && <p className="text-xs text-red-400 text-center">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-medium text-sm"
          >
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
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

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <div className="w-full max-w-sm bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-5">
          <div className="text-center space-y-2">
            <h1 className="text-xl font-bold">Mở khóa Kho Code</h1>
            <p className="text-sm text-slate-300">Vui lòng nhập mã PIN 6 số để mở khóa.</p>
          </div>
          <PinCodeInput onVerify={verifyVaultPin} onSuccess={() => setUnlocked(true)} />
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="w-full text-xs text-slate-400 hover:text-slate-200"
          >
            Đăng xuất / đổi tài khoản
          </button>
        </div>
      </div>
    );
  }

  return children;
}
