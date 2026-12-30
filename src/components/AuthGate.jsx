import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [allowed, setAllowed] = useState(null);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(true);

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
    await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin },
    });
    setSent(true);
  };

  if (loading) return <div className="p-10 text-center">Đang kiểm tra quyền truy cập...</div>;

  // Chưa đăng nhập
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4">
          <h1 className="text-xl font-bold">Đăng nhập riêng tư</h1>
          {sent ? (
            <p className="text-sm text-emerald-400">Đã gửi link đăng nhập vào email của bạn. Hãy mở mail để vào web.</p>
          ) : (
            <>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Nhập email được phép..."
                className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm"
              />
              <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium text-sm">
                Gửi link đăng nhập
              </button>
            </>
          )}
        </form>
      </div>
    );
  }

  // Đã đăng nhập nhưng email KHÔNG nằm trong danh sách cho phép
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
