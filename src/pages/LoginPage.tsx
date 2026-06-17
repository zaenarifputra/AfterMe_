import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { Check, ChevronLeft, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useI18n } from '../lib/useI18n';

type AuthView = 'login' | 'signup' | 'forgot';

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const FloatingInput = ({ label, type, value, onChange, placeholder, isPassword = false, error = false }: any) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const hasValue = value.length > 0;
  return (
    <div className="relative group w-full mb-3">
      <label 
        className={`absolute left-4 top-2 text-[10px] uppercase tracking-widest font-bold transition-all z-10 pointer-events-none ${
          isFocused || hasValue ? 'opacity-100 text-[#A8C7FA] translate-y-0' : 'opacity-0 text-[#C4C7C5] translate-y-1'
        } ${error ? '!text-[#FF3B30]' : ''}`}
      >
        {label}
      </label>
      <input 
        type={isPassword ? (showPassword ? 'text' : 'password') : type} 
        value={value}
        onChange={onChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={isFocused ? "" : placeholder}
        className={`w-full h-[52px] px-4 ${isFocused || hasValue ? 'pt-5 pb-1' : 'py-0'} rounded-[15px] bg-[#131314] backdrop-blur-xl border border-[#444746] shadow-sm text-[#E3E3E3] placeholder-[#C4C7C5]/90 focus:outline-none focus:bg-[#282A2C] focus:border-[#A8C7FA] focus:ring-1 focus:ring-[#A8C7FA] transition-all duration-300 font-medium text-[15px] ${isPassword ? 'pr-12' : ''} ${error ? '!border-[#FF3B30] !ring-[#FF3B30]' : ''}`}
        required
      />
      {isPassword && hasValue && (
        <button 
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center opacity-40 hover:opacity-100 transition-opacity text-[#E3E3E3] focus:outline-none"
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  );
};

export function LoginPage({ onBack }: { onBack?: () => void }) {
  const { loginUser, signupUser, resendEmailConfirmation, signInWithGoogle, sendPasswordReset } = useApp();
  const { tr, locale } = useI18n();
  const [view, setView] = useState<AuthView>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingConfirmation, setIsResendingConfirmation] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const canResendConfirmation = (errorMsg.toLowerCase().includes('email belum dikonfirmasi') || successMsg.toLowerCase().includes('kirim ulang email konfirmasi')) && email.trim().length > 0;

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const result = await signInWithGoogle();
      if (result.error) setErrorMsg(result.error);
    } catch {
      setErrorMsg(locale === 'id' ? 'Tidak bisa memulai login Google.' : 'Unable to start Google sign-in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim() || isResendingConfirmation) return;
    setIsResendingConfirmation(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const result = await resendEmailConfirmation(email.trim());
      if (result.error) {
        setErrorMsg(result.error);
        return;
      }
      setSuccessMsg(
        locale === 'id'
          ? 'Email konfirmasi baru sudah dikirim. Cek inbox atau folder spam, lalu klik tautannya sebelum masuk.'
          : 'A new confirmation email has been sent. Check your inbox or spam folder, then click the link before signing in.'
      );
    } finally {
      setIsResendingConfirmation(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (view === 'forgot') {
      if (email.trim()) {
        setIsSubmitting(true);
        try {
          const result = await sendPasswordReset(email.trim());
          if (result.error) { setErrorMsg(result.error); return; }
          setSuccessMsg('Reset link sent. Please check your email.');
          setView('login');
        } finally {
          setIsSubmitting(false);
        }
      }
      return;
    }

    if (view === 'signup') {
      if (password !== confirmPassword) { setErrorMsg(tr('auth.passwordMismatch')); return; }
      setIsSubmitting(true);
      try {
        const result = await signupUser(name.trim(), email.trim(), password);
        if (result.error) { setErrorMsg(result.error); return; }
        setView('login');
        setPassword('');
        setConfirmPassword('');
        setErrorMsg('');
        if (result.emailSendFailed) {
          setSuccessMsg(
            locale === 'id'
              ? 'Akun berhasil dibuat, tetapi email konfirmasi gagal dikirim. Silakan masuk dan klik "Kirim ulang email konfirmasi" jika diperlukan.'
              : 'Account created, but confirmation email could not be sent. Please sign in and click "Resend confirmation email" if needed.'
          );
        } else {
          setSuccessMsg(
            result.needsEmailConfirmation
              ? (locale === 'id'
                ? 'Akun berhasil dibuat. Cek inbox atau spam, lalu klik tautan konfirmasi sebelum masuk.'
                : 'Account created. Check your inbox or spam folder, then click the confirmation link before signing in.')
              : (locale === 'id' ? 'Akun berhasil dibuat. Silakan masuk untuk melanjutkan.' : 'Account created. Please sign in to continue.')
          );
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Login
    setIsSubmitting(true);
    try {
      const result = await loginUser(email.trim(), password);
      if (result.error) setErrorMsg(result.error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#131314] text-[#E3E3E3] font-sans flex items-center justify-center relative overflow-hidden px-4 py-6">
        
        {/* Soft Glowing Orbs (Abstract Background) */}
        <div className="absolute top-[-10%] right-[-20%] w-[80%] h-[40%] bg-[#1E1F20] rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-20%] w-[80%] h-[40%] bg-[#1E1F20] rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute top-[30%] left-[10%] w-[50%] h-[30%] bg-[#1E1F20] rounded-full blur-[60px] pointer-events-none" />

        <motion.div 
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[430px] p-6 sm:p-8 rounded-[28px] bg-[#1E1F20] backdrop-blur-[40px] shadow-lg border border-[#444746] relative overflow-hidden flex flex-col max-h-[92vh]"
        >

          <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar pb-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {(view === 'forgot' || onBack) && (
                  <button 
                    onClick={() => {
                      if (view === 'forgot') {
                        setView('login');
                      } else if (onBack) {
                        onBack();
                      }
                    }}
                    className="w-9 h-9 rounded-full bg-[#282A2C] shadow-sm flex items-center justify-center mb-5 hover:bg-[#444746] transition-all border border-[#444746] cursor-pointer"
                  >
                    <ChevronLeft size={18} strokeWidth={2.5} className="text-[#E3E3E3] -ml-0.5" />
                  </button>
                )}

                <div className="text-center mb-7 mt-1">
                  <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight leading-tight mb-2 text-[#E3E3E3]">
                    {view === 'login' ? tr('auth.loginTitle') : view === 'signup' ? tr('auth.signupTitle') : tr('auth.forgotTitle')}
                  </h1>
                  <p className="text-[13px] sm:text-[14px] text-[#C4C7C5] font-medium leading-relaxed max-w-[310px] mx-auto">
                    {view === 'login' ? tr('auth.loginSubtitle') : 
                     view === 'signup' ? tr('auth.signupSubtitle') : 
                     tr('auth.forgotSubtitle')}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMsg && (
                    <div className="px-4 py-3 rounded-[14px] bg-[#FF3B30]/10 border border-[#FF3B30]/25 text-[#FF6B63] text-[13px] font-semibold leading-relaxed text-center space-y-3">
                      <p>{errorMsg}</p>
                      {canResendConfirmation && (
                        <button
                          type="button"
                          onClick={handleResendConfirmation}
                          disabled={isResendingConfirmation}
                          className="inline-flex items-center justify-center rounded-[12px] border border-[#FF6B63]/40 px-3 py-2 text-[12px] font-bold text-[#FFD1CE] transition-colors hover:bg-[#FF3B30]/15 disabled:opacity-60"
                        >
                          {isResendingConfirmation
                            ? (locale === 'id' ? 'Mengirim...' : 'Sending...')
                            : (locale === 'id' ? 'Kirim ulang email konfirmasi' : 'Resend confirmation email')}
                        </button>
                      )}
                    </div>
                  )}
                  {successMsg && (
                    <div className="px-4 py-3 rounded-[14px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[13px] font-semibold leading-relaxed text-center space-y-3">
                      <p>{successMsg}</p>
                      {canResendConfirmation && (
                        <button
                          type="button"
                          onClick={handleResendConfirmation}
                          disabled={isResendingConfirmation}
                          className="inline-flex items-center justify-center rounded-[12px] border border-emerald-400/40 px-3 py-2 text-[12px] font-bold text-emerald-200 transition-colors hover:bg-emerald-500/15 disabled:opacity-60"
                        >
                          {isResendingConfirmation
                            ? (locale === 'id' ? 'Mengirim...' : 'Sending...')
                            : (locale === 'id' ? 'Kirim ulang email konfirmasi' : 'Resend confirmation email')}
                        </button>
                      )}
                    </div>
                  )}
                  {view === 'signup' && (
                    <>
                      <FloatingInput 
                        label={tr('auth.fullName')} 
                        type="text" 
                        value={name} 
                        onChange={(e: any) => setName(e.target.value)} 
                        placeholder={tr('auth.fullName')} 
                      />
                    </>
                  )}
                  
                  <FloatingInput 
                    label={tr('auth.email')} 
                    type="email" 
                    value={email} 
                    onChange={(e: any) => setEmail(e.target.value)} 
                    placeholder={tr('auth.email')} 
                  />

                  {view !== 'forgot' && (
                    <FloatingInput 
                      label={tr('auth.password')} 
                      type="password" 
                      value={password} 
                      onChange={(e: any) => setPassword(e.target.value)} 
                      placeholder={tr('auth.password')} 
                      isPassword={true}
                    />
                  )}

                  {view === 'signup' && (
                    <FloatingInput 
                      label={tr('auth.confirmPassword')} 
                      type="password" 
                      value={confirmPassword} 
                      onChange={(e: any) => setConfirmPassword(e.target.value)} 
                      placeholder={tr('auth.confirmPassword')} 
                      isPassword={true}
                      error={confirmPassword.length > 0 && confirmPassword !== password}
                    />
                  )}

                  {view === 'login' && (
                    <div className="flex items-center justify-between px-1 pt-2 pb-2 mb-2">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <div className={`w-4 h-4 rounded-[5px] flex items-center justify-center transition-all ${rememberMe ? 'bg-[#A8C7FA] shadow-none ring-1 ring-[#A8C7FA]' : 'bg-[#131314] group-hover:bg-[#282A2C] border border-[#444746] text-transparent'}`}>
                          {rememberMe && <Check size={11} className="text-[#000000]" strokeWidth={4} />}
                        </div>
                        <input 
                          type="checkbox" 
                          className="hidden" 
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                        />
                        <span className="text-[12px] font-semibold text-[#C4C7C5]">{tr('auth.rememberMe')}</span>
                      </label>
                      <button 
                        type="button" 
                        onClick={() => setView('forgot')}
                        className="text-[12px] font-semibold text-[#A8C7FA] hover:text-[#A8C7FA]/80 transition-colors"
                      >
                        {tr('auth.forgotPassword')}
                      </button>
                    </div>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={isSubmitting || !email.trim() || (view !== 'forgot' && !password.trim()) || (view === 'signup' && (!name.trim() || password !== confirmPassword))}
                    className="w-full h-12 mt-2 bg-[#A8C7FA] text-[#000000] rounded-[16px] font-bold text-[15px] shadow-sm hover:bg-[#A8C7FA]/90 transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center backdrop-blur-md group"
                  >
                    {isSubmitting ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      <span className="flex items-center gap-2">
                        {view === 'login' ? tr('auth.signIn') : view === 'signup' ? tr('auth.createAccount') : tr('auth.sendReset')}
                        <motion.span
                          animate={{ x: [0, 6, 0] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                          className={`inline-flex items-center ${isSubmitting ? 'hidden' : 'opacity-80'}`}
                        >
                          <ArrowRight size={16} strokeWidth={2.5}/>
                        </motion.span>
                      </span>
                    )}
                  </motion.button>
                </form>

                {view !== 'forgot' && (
                  <div className="mt-7">
                    <div className="relative flex items-center py-2 mb-4">
                      <div className="flex-grow border-t border-[#444746]"></div>
                      <span className="flex-shrink-0 mx-3 text-[#C4C7C5] text-[10px] font-bold uppercase tracking-widest">{tr('auth.orContinueWith')}</span>
                      <div className="flex-grow border-t border-[#444746]"></div>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <button type="button" onClick={handleGoogleSignIn} disabled={isSubmitting} className="flex items-center justify-center gap-3 h-12 bg-[#282A2C] hover:bg-[#444746] shadow-sm rounded-[16px] transition-all border border-[#444746] text-[#E3E3E3] disabled:opacity-50 font-semibold text-[14px]">
                        {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <GoogleIcon />}
                        {locale === 'id' ? 'Lanjutkan dengan Google' : 'Continue with Google'}
                      </button>
                    </div>
                    
                    {view === 'login' && (
                      <p className="text-[13px] text-center font-medium text-[#C4C7C5] mt-8 mb-2">
                        {tr('auth.noAccount')}{' '}
                        <button onClick={() => setView('signup')} className="text-[#A8C7FA] font-bold hover:underline">
                          {tr('auth.signUp')}
                        </button>
                      </p>
                    )}
                  </div>
                )}
                
                {view === 'signup' && (
                  <p className="text-[13px] text-center font-medium text-[#C4C7C5] mt-8 mb-2">
                    {tr('auth.haveAccount')}{' '}
                    <button onClick={() => setView('login')} className="text-[#A8C7FA] font-bold hover:underline">
                      {tr('auth.signInLink')}
                    </button>
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
    </div>
  );
}
