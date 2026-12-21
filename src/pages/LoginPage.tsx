import React, { useState } from 'react';
import { Language, ShopSettings } from '../types';
import { translations } from '../translations/i18n';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  Scissors, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  LogIn, 
  Globe, 
  ShieldCheck,
  Ruler,
  FileText,
  AlertCircle
} from 'lucide-react';

interface LoginViewProps {
  language: Language;
  shopSettings: ShopSettings;
  onLanguageChange: (lang: Language) => void;
  onLoginSuccess: (user: { email: string; name: string }) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  language,
  shopSettings,
  onLanguageChange,
  onLoginSuccess,
}) => {
  const t = translations[language];
  const isRtl = language === 'fa' || language === 'ps';

  // Strictly empty state with no pre-filled credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError(language === 'en' ? 'Supabase connection is not configured.' : language === 'fa' ? 'اتصال به سوپابیس تنظیم نشده است.' : 'د سوپابېس اتصال نه دی تنظیم شوی.');
      return;
    }
    setIsLoading(true);

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (loginError || !data.user) {
        if (loginError?.code === 'email_not_confirmed') {
          setError(language === 'en' ? 'Confirm your email address before signing in.' : language === 'fa' ? 'پیش از ورود، آدرس ایمیل خود را تأیید کنید.' : 'له ننوتلو مخکې خپل بریښنالیک تایید کړئ.');
        } else if (loginError?.status === 429) {
          setError(language === 'en' ? 'Too many attempts. Please try again later.' : language === 'fa' ? 'تعداد تلاش‌ها زیاد است. بعداً دوباره تلاش کنید.' : 'هڅې ډېرې شوې دي. وروسته بیا هڅه وکړئ.');
        } else if (loginError?.code === 'invalid_credentials') {
          setError(t.invalidCredentials);
        } else {
          throw loginError || new Error('Sign-in failed');
        }
        return;
      }
      if (data.user.app_metadata?.shop_staff !== true) {
        await supabase.auth.signOut({ scope: 'local' });
        setError(language === 'en' ? 'Your email and password are correct. Ask your shop administrator to enable staff access for this account.' : language === 'fa' ? 'ایمیل و رمز عبور درست است. از مدیر دکان بخواهید دسترسی کارمند را برای این حساب فعال کند.' : 'بریښنالیک او پټنوم سم دي. د دوکان له مدیر څخه وغواړئ چې دې حساب ته د کارکوونکي لاسرسی ورکړي.');
        return;
      }
      onLoginSuccess({
        email: data.user.email || email.trim().toLowerCase(),
        name: String(data.user.user_metadata?.name || data.user.email?.split('@')[0] || 'Admin'),
      });
    } catch {
      setError(language === 'en' ? 'Unable to reach the sign-in service or complete sign-in. Please try again.' : language === 'fa' ? 'ورود به سیستم انجام نشد. دوباره تلاش کنید.' : 'ننوتل بشپړ نه شول. بیا هڅه وکړئ.');
    } finally {
      setIsLoading(false);
    }
  };

  const shopTitle = language === 'ps' 
    ? shopSettings.shopNamePs || 'Rayan Tailor Management'
    : language === 'fa' 
    ? shopSettings.shopNameFa || 'Rayan Tailor Management'
    : shopSettings.shopNameEn || 'Rayan Tailor Management';

  return (
    <div className="min-h-screen bg-night text-stone-100 flex flex-col justify-between selection:bg-accent/40 relative overflow-hidden">
      {/* Background Decorative Accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header / Language Switcher */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white font-black shadow-lg shadow-accent/20">
            <img src={shopSettings.logoUrl || '/rayan-logo.jpg'} alt="Rayan Tailor Management" className="h-full w-full rounded-xl object-contain" />
          </div>
          <div className="hidden sm:block min-w-0">
            <span className="font-extrabold text-sm sm:text-base text-white tracking-wide block break-all leading-tight">
              {shopTitle}
            </span>
            <span className="text-[11px] text-accent-soft font-medium block">
              {t.appSubtitle}
            </span>
          </div>
        </div>

        {/* Trilingual Toggle */}
        <div className="flex items-center gap-1 bg-night-raised p-1 rounded-xl border border-stone-800 shadow-xs">
          <Globe className="w-3.5 h-3.5 text-accent-soft mx-1.5 hidden sm:inline-block" />
          <button
            type="button"
            onClick={() => onLanguageChange('fa')}
            id="login-lang-fa"
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
              language === 'fa'
                ? 'bg-accent text-white font-black shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            دری
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('ps')}
            id="login-lang-ps"
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
              language === 'ps'
                ? 'bg-accent text-white font-black shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            پښتو
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            id="login-lang-en"
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
              language === 'en'
                ? 'bg-accent text-white font-black shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </header>

      {/* Main Login Card Container */}
      <main className="rayan-login">
        <div className="rayan-photo"><img src="/tailor-workshop.jpg" alt="" /><h1 dir="ltr">Rayan Tailor<br/>Management</h1><p>{language === 'en' ? 'From the first measurement to the final fitting.' : language === 'fa' ? 'از نخستین اندازه‌گیری تا پروی نهایی.' : 'له لومړۍ اندازې تر وروستۍ ازموینې پورې.'}</p></div>
        <div className="rayan-signin">
          <img src="/rayan-logo.jpg" alt="Rayan Tech Solutions" width="72" height="72" className="rounded-full mb-4"/>
          <h2 className="text-2xl font-bold mb-5">{language === 'en' ? 'Sign in' : language === 'fa' ? 'ورود به سیستم' : 'سیستم ته ننوتل'}</h2>
          {/* Error Alert Message */}
          {error && (
            <div className="mb-5 p-3.5 bg-rose-950/70 border border-rose-800/80 rounded-xl text-rose-200 text-xs flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field - Empty with standard placeholder */}
            <div>
              <label 
                htmlFor="login-email" 
                className="block text-xs font-bold text-stone-300 mb-1.5"
              >
                {t.email}
              </label>
              <div className="relative">
                <div className={`absolute inset-y-0 ${isRtl ? 'right-0 pr-3.5' : 'left-0 pl-3.5'} flex items-center pointer-events-none text-stone-300`}>
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="login-email"
                  type="email" autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={language === 'fa' ? 'ایمیل خود را وارد نمایید...' : language === 'ps' ? 'خپل بریښنالیک ولیکئ...' : 'Enter your email...'}
                  dir="ltr"
                  className={`w-full py-2.5 bg-night border border-stone-700 focus:border-accent focus:ring-2 focus:ring-accent/20 rounded-xl text-sm text-white placeholder-stone-300 font-mono transition outline-none ${
                    isRtl ? 'pr-10 pl-3.5 text-right' : 'pl-10 pr-3.5 text-left'
                  }`}
                />
              </div>
            </div>

            {/* Password Field - Empty, no hints */}
            <div>
              <label 
                htmlFor="login-password" 
                className="block text-xs font-bold text-stone-300 mb-1.5"
              >
                {t.password}
              </label>
              <div className="relative">
                <div className={`absolute inset-y-0 ${isRtl ? 'right-0 pr-3.5' : 'left-0 pl-3.5'} flex items-center pointer-events-none text-stone-300`}>
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={language === 'fa' ? 'رمز عبور خود را وارد نمایید...' : language === 'ps' ? 'خپل پټنوم دننه کړئ...' : 'Enter your password...'}
                  dir="ltr"
                  className={`w-full py-2.5 bg-night border border-stone-700 focus:border-accent focus:ring-2 focus:ring-accent/20 rounded-xl text-sm text-white placeholder-stone-300 font-mono transition outline-none ${
                    isRtl ? 'pr-10 pl-10' : 'pl-10 pr-10'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute inset-y-0 ${isRtl ? 'left-0 pl-3.5' : 'right-0 pr-3.5'} flex items-center text-stone-300 hover:text-white transition cursor-pointer`}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              id="login-submit-button"
              className="w-full py-3 px-4 bg-accent hover:bg-accent-hover active:bg-accent-hover disabled:opacity-50 text-white font-black rounded-xl text-sm shadow-lg shadow-accent/20 flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer mt-3"
            >
              <LogIn className="w-4 h-4 stroke-[2.5]" />
              <span>{isLoading ? t.loading : t.signInBtn}</span>
            </button>
          </form>

          </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto px-4 py-4 text-center text-stone-300 text-xs z-10">
        <p>© {new Date().getFullYear()} {shopTitle} • {language === 'fa' ? 'تمامی حقوق محفوظ است' : language === 'ps' ? 'ټولې حقونه خوندي دي' : 'All rights reserved'}</p>
      </footer>
    </div>
  );
};
