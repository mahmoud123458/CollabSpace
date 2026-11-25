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
