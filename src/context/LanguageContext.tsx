import React, { createContext, useContext, useEffect, useState } from 'react';

type Language = 'en' | 'ar';

interface LanguageContextType {
  lang: Language;
  isRtl: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, defaultText?: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.projects': 'Projects',
    'nav.kanban': 'Kanban Board',
    'nav.teams': 'Teams',
    'nav.meetings': 'Meetings',
    'nav.files': 'Files & Assets',
    'nav.chat': 'Project Chat',
    'nav.reports': 'Reports & Analytics',
    'nav.users': 'User Management',
    'nav.ai_settings': 'System Settings',
    'nav.audit_logs': 'Audit Logs',
    'nav.profile': 'My Profile',
    'nav.logout': 'Sign Out',
    'dashboard.welcome': 'Welcome back',
    'dashboard.active_projects': 'Active Projects',
    'dashboard.tasks_overview': 'Tasks Overview',
    'dashboard.productivity': 'Overall Velocity',
    'common.search': 'Search anything...',
    'common.new': 'Create New',
    'common.cancel': 'Cancel',
    'common.save': 'Save Changes',
    'common.delete': 'Delete',
    'common.loading': 'Loading...',
    'auth.language.english': 'English',
    'auth.language.arabic': 'العربية',
    'auth.language.switchToEnglish': 'Switch to English',
    'auth.language.switchToArabic': 'Switch to Arabic',
    'auth.title.signIn': 'Sign In',
    'auth.title.signUp': 'Sign Up',
    'auth.title.resetPassword': 'Reset Password',
    'auth.title.verifyCode': 'Verify Code',
    'auth.title.newPassword': 'New Password',
    'auth.subtitle.welcomeBack': "Welcome back, you've been missed!",
    'auth.subtitle.createAccount': 'Create your Collabspace account',
    'auth.subtitle.forgotPassword': 'Enter your email to receive a reset code',
    'auth.subtitle.verifyCode': 'Enter the 6-digit code sent to your email',
    'auth.subtitle.newPassword': 'Create a strong, new password',
    'auth.google': 'Sign With Google',
    'auth.or': 'OR',
    'auth.email': 'Email',
    'auth.emailPlaceholder': 'Your Email',
    'auth.password': 'Password',
    'auth.passwordMinLength': 'Password (min 8 chars)',
    'auth.confirmPassword': 'Confirm Password',
    'auth.confirm': 'Confirm',
    'auth.fullName': 'Full Name',
    'auth.rememberMe': 'Remember Me',
    'auth.forgotPasswordLink': 'Forget Password?',
    'auth.logIn': 'Log in',
    'auth.noAccount': 'Don’t have an account yet?',
    'auth.signUp': 'Sign Up',
    'auth.alreadyHaveAccount': 'Already have an account?',
    'auth.createAccount': 'Create Account',
    'auth.sendResetCode': 'Send Reset Code',
    'auth.backToSignIn': '← Back to Sign In',
    'auth.otpPlaceholder': '6-Digit OTP',
    'auth.verifyCode': 'Verify Code',
    'auth.newPasswordMinLength': 'New Password (min 8 chars)',
    'auth.saveNewPassword': 'Save New Password',
    'auth.footer': '© 2025 Collabspace — Team C Competition Entry',
    'auth.error.fillFields': 'Please fill in all fields',
    'auth.error.passwordMismatch': 'Passwords do not match',
    'auth.error.enterEmail': 'Enter your email',
    'auth.error.enterOtp': 'Enter the OTP',
    'auth.error.enterNewPassword': 'Enter new password',
    'auth.error.googleAuthentication': 'Google authentication failed',
    'auth.error.login': 'Login failed',
    'auth.error.registration': 'Registration failed',
    'auth.error.sendOtp': 'Failed to send OTP',
    'auth.error.invalidOtp': 'Invalid OTP',
    'auth.error.reset': 'Reset failed',
    'auth.success.google': 'Signed in with Google! 🎉',
    'auth.success.welcomeBack': 'Welcome back! 🎉',
    'auth.success.accountCreated': 'Account created! Welcome 🚀',
    'auth.success.otpSent': 'OTP sent to your email ✉️',
    'auth.success.otpVerified': 'OTP verified ✅',
    'auth.success.passwordReset': 'Password reset successfully! Please sign in.',
  },
  ar: {
    'nav.dashboard': 'لوحة التحكم',
    'nav.projects': 'المشاريع',
    'nav.kanban': 'لوحة كانبان',
    'nav.teams': 'فرق العمل',
    'nav.meetings': 'الاجتماعات والملاحظات',
    'nav.files': 'إدارة الملفات',
    'nav.chat': 'المحادثات المباشرة',
    'nav.reports': 'التقارير والإحصائيات',
    'nav.users': 'إدارة المستخدمين',
    'nav.ai_settings': 'إعدادات النظام والأتمتة',
    'nav.audit_logs': 'سجل التدقيق والأمان',
    'nav.profile': 'الملف الشخصي',
    'nav.logout': 'تسجيل الخروج',
    'dashboard.welcome': 'مرحباً بك مجدداً',
    'dashboard.active_projects': 'المشاريع النشطة',
    'dashboard.tasks_overview': 'ملخص المهام',
    'dashboard.productivity': 'معدل الإنجاز العام',
    'common.search': 'ابحث عن أي شيء...',
    'common.new': 'إضافة جديد',
    'common.cancel': 'إلغاء',
    'common.save': 'حفظ التعديلات',
    'common.delete': 'حذف',
    'common.loading': 'جاري التحميل...',
    'auth.language.english': 'English',
    'auth.language.arabic': 'العربية',
    'auth.language.switchToEnglish': 'التبديل إلى الإنجليزية',
    'auth.language.switchToArabic': 'التبديل إلى العربية',
    'auth.title.signIn': 'تسجيل الدخول',
    'auth.title.signUp': 'إنشاء حساب',
    'auth.title.resetPassword': 'إعادة تعيين كلمة المرور',
    'auth.title.verifyCode': 'التحقق من الرمز',
    'auth.title.newPassword': 'كلمة مرور جديدة',
    'auth.subtitle.welcomeBack': 'مرحبًا بعودتك، لقد افتقدناك!',
    'auth.subtitle.createAccount': 'أنشئ حسابك في Collabspace',
    'auth.subtitle.forgotPassword': 'أدخل بريدك الإلكتروني لاستلام رمز إعادة التعيين',
    'auth.subtitle.verifyCode': 'أدخل الرمز المكوّن من 6 أرقام المُرسل إلى بريدك الإلكتروني',
    'auth.subtitle.newPassword': 'أنشئ كلمة مرور جديدة وقوية',
    'auth.google': 'تسجيل الدخول باستخدام Google',
    'auth.or': 'أو',
    'auth.email': 'البريد الإلكتروني',
    'auth.emailPlaceholder': 'بريدك الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.passwordMinLength': 'كلمة المرور (8 أحرف على الأقل)',
    'auth.confirmPassword': 'تأكيد كلمة المرور',
    'auth.confirm': 'تأكيد',
    'auth.fullName': 'الاسم الكامل',
    'auth.rememberMe': 'تذكرني',
    'auth.forgotPasswordLink': 'نسيت كلمة المرور؟',
    'auth.logIn': 'دخول',
    'auth.noAccount': 'ليس لديك حساب بعد؟',
    'auth.signUp': 'إنشاء حساب',
    'auth.alreadyHaveAccount': 'لديك حساب بالفعل؟',
    'auth.createAccount': 'إنشاء حساب',
    'auth.sendResetCode': 'إرسال رمز إعادة التعيين',
    'auth.backToSignIn': '← العودة لتسجيل الدخول',
    'auth.otpPlaceholder': 'رمز التحقق المكوّن من 6 أرقام',
    'auth.verifyCode': 'التحقق من الرمز',
    'auth.newPasswordMinLength': 'كلمة مرور جديدة (8 أحرف على الأقل)',
    'auth.saveNewPassword': 'حفظ كلمة المرور الجديدة',
    'auth.footer': '© 2025 Collabspace — مشروع فريق C للمسابقة',
    'auth.error.fillFields': 'يرجى ملء جميع الحقول',
    'auth.error.passwordMismatch': 'كلمتا المرور غير متطابقتين',
    'auth.error.enterEmail': 'أدخل بريدك الإلكتروني',
    'auth.error.enterOtp': 'أدخل رمز التحقق',
    'auth.error.enterNewPassword': 'أدخل كلمة مرور جديدة',
    'auth.error.googleAuthentication': 'فشل تسجيل الدخول باستخدام Google',
    'auth.error.login': 'فشل تسجيل الدخول',
    'auth.error.registration': 'فشل إنشاء الحساب',
    'auth.error.sendOtp': 'تعذر إرسال رمز التحقق',
    'auth.error.invalidOtp': 'رمز التحقق غير صالح',
    'auth.error.reset': 'تعذرت إعادة تعيين كلمة المرور',
    'auth.success.google': 'تم تسجيل الدخول باستخدام Google! 🎉',
    'auth.success.welcomeBack': 'مرحبًا بعودتك! 🎉',
    'auth.success.accountCreated': 'تم إنشاء الحساب! أهلًا بك 🚀',
    'auth.success.otpSent': 'تم إرسال رمز التحقق إلى بريدك الإلكتروني ✉️',
    'auth.success.otpVerified': 'تم التحقق من الرمز ✅',
    'auth.success.passwordReset': 'تم تغيير كلمة المرور بنجاح! يرجى تسجيل الدخول.',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('collabspace_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });

  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    localStorage.setItem('collabspace_lang', lang);
  }, [lang, isRtl]);

  const setLanguage = (newLang: Language) => setLang(newLang);
  const toggleLanguage = () => setLang(prev => (prev === 'en' ? 'ar' : 'en'));

  const t = (key: string, defaultText?: string) => {
    return translations[lang][key] || defaultText || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, isRtl, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};
