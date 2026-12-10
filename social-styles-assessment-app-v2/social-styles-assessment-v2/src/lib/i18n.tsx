'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'ar';

const en = {
  brand: 'Social Styles',
  signIn: 'Log in', signUp: 'Create account', signOut: 'Log out', language: 'العربية',
  email: 'Email', password: 'Password', passwordHint: 'At least 8 characters',
  heroSub: 'Find where you sit on the two axes of social behavior: how you assert, and how you respond.',
  heroFacts: '30 questions · 20 minutes · one attempt per account',
  ctaStart: 'Start the assessment', ctaContinue: 'Continue', providedBy: 'Provided by',
  loginTitle: 'Log in', registerTitle: 'Create your account',
  noAccount: 'No account yet?', haveAccount: 'Already registered?',
  checkEmail: 'Account created. Check your inbox to confirm your email, then log in.',
  working: 'Please wait…', authFailed: 'Could not complete the request. Check your details and try again.',
  instrTitle: 'Before you begin',
  instr1: 'Enter your four-part full name, age, phone number and email. These identify you.',
  instr2: 'Each account can take the assessment once. After you submit, it cannot be retaken.',
  instr3: 'There are 30 questions. Each has two statements. Pick the one that describes you better.',
  instr4: 'Answer every question, then submit at the end.',
  instr5: 'You have 20 minutes, starting after a short countdown. If time runs out, you can add 2, 4 or 5 minutes.',
  proceed: 'I understand – continue',
  detailsTitle: 'Your details', detailsSub: 'All fields are required.',
  fullName: 'Full name', fullNameHint: 'Four parts, e.g. first, father, grandfather, family',
  age: 'Age', phone: 'Phone number', phoneHint: 'Digits only, with country code if you like (+249…)',
  emailLocked: 'Taken from your account', saveContinue: 'Save and continue',
  errName: 'Enter your full name in four parts.', errAge: 'Enter a valid age (10–100).',
  errPhone: 'Enter a valid phone number (7–15 digits).',
  errLocked: 'Your details are locked because the assessment has started.',
  errGeneric: 'Something went wrong. Try again.',
  getReady: 'Get ready', go: 'Start',
  question: 'Question', of: 'of', answered: 'answered', timeLeft: 'Time left',
  prev: 'Previous', next: 'Next', submit: 'Submit assessment', needAll: 'Answer all questions to submit.',
  confirmTitle: 'Submit your assessment?', confirmBody: 'You cannot change your answers or retake the assessment after this.',
  cancel: 'Keep reviewing', confirmSubmit: 'Submit now', submitting: 'Submitting…',
  timeUpTitle: 'Do you need more time?', timeUpBody: 'Time is up. Your answers are saved. Choose how much to add.',
  add2: 'Add 2 minutes', add4: 'Add 4 minutes', add5: 'Add 5 minutes',
  offline: 'Connection problem. Your answers are kept here and will be saved when you reconnect.',
  submitFailed: 'Submission failed. Check your connection and try again.',
  completedTitle: 'Assessment already completed',
  completedBody: 'You have already completed this assessment. Each account is allowed to take the assessment only once.',
  viewResults: 'View your results',
  resultsTitle: 'Your social style', preparedFor: 'Prepared for', submittedOn: 'Submitted',
  distribution: 'Style distribution', dominant: 'Dominant style', letterScores: 'Letter scores',
  analytical: 'Analytical', driving: 'Driving', amiable: 'Amiable', expressive: 'Expressive',
  points: 'pts',
  linkProblem: 'This confirmation link has expired or was already used. If you already confirmed your email, just log in below.',
};

const ar: Record<keyof typeof en, string> = {
  brand: 'الأنماط الاجتماعية',
  signIn: 'تسجيل الدخول', signUp: 'إنشاء حساب', signOut: 'تسجيل الخروج', language: 'English',
  email: 'البريد الإلكتروني', password: 'كلمة المرور', passwordHint: '8 أحرف على الأقل',
  heroSub: 'اكتشف موقعك على محورَي السلوك الاجتماعي: كيف تفرض حضورك، وكيف تستجيب للآخرين.',
  heroFacts: '30 سؤالاً · 20 دقيقة · محاولة واحدة لكل حساب',
  ctaStart: 'ابدأ الاختبار', ctaContinue: 'متابعة', providedBy: 'تقديم',
  loginTitle: 'تسجيل الدخول', registerTitle: 'إنشاء حسابك',
  noAccount: 'ليس لديك حساب؟', haveAccount: 'لديك حساب بالفعل؟',
  checkEmail: 'تم إنشاء الحساب. افتح بريدك لتأكيد البريد الإلكتروني ثم سجّل الدخول.',
  working: 'يرجى الانتظار…', authFailed: 'تعذّر إكمال الطلب. تحقق من بياناتك وحاول مرة أخرى.',
  instrTitle: 'قبل أن تبدأ',
  instr1: 'أدخل اسمك الرباعي وعمرك ورقم هاتفك وبريدك الإلكتروني. تُستخدم هذه البيانات لتحديد هويتك.',
  instr2: 'يُسمح لكل حساب بمحاولة واحدة فقط للاختبار. بعد التسليم لا يمكن إعادة الاختبار.',
  instr3: 'يتكون الاختبار من 30 سؤالاً، في كل سؤال عبارتان. اختر العبارة التي تصفك أكثر.',
  instr4: 'أجب عن جميع الأسئلة ثم سلّم الاختبار في النهاية.',
  instr5: 'مدة الاختبار 20 دقيقة وتبدأ بعد عدّ تنازلي قصير. إذا انتهى الوقت يمكنك إضافة دقيقتين أو 4 أو 5 دقائق.',
  proceed: 'فهمت – متابعة',
  detailsTitle: 'بياناتك', detailsSub: 'جميع الحقول مطلوبة.',
  fullName: 'الاسم الكامل', fullNameHint: 'أربعة مقاطع، مثل: الاسم والأب والجد والعائلة',
  age: 'العمر', phone: 'رقم الهاتف', phoneHint: 'أرقام فقط، ويمكن إضافة رمز الدولة (+249…)',
  emailLocked: 'مأخوذ من حسابك', saveContinue: 'حفظ ومتابعة',
  errName: 'أدخل اسمك الكامل من أربعة مقاطع.', errAge: 'أدخل عمراً صحيحاً (من 10 إلى 100).',
  errPhone: 'أدخل رقم هاتف صحيحاً (من 7 إلى 15 رقماً).',
  errLocked: 'بياناتك مقفلة لأن الاختبار قد بدأ.',
  errGeneric: 'حدث خطأ ما. حاول مرة أخرى.',
  getReady: 'استعد', go: 'ابدأ',
  question: 'السؤال', of: 'من', answered: 'تمت الإجابة', timeLeft: 'الوقت المتبقي',
  prev: 'السابق', next: 'التالي', submit: 'تسليم الاختبار', needAll: 'أجب عن جميع الأسئلة لتتمكن من التسليم.',
  confirmTitle: 'هل تريد تسليم الاختبار؟', confirmBody: 'لا يمكنك تغيير إجاباتك أو إعادة الاختبار بعد ذلك.',
  cancel: 'مواصلة المراجعة', confirmSubmit: 'سلّم الآن', submitting: 'جارٍ التسليم…',
  timeUpTitle: 'هل تحتاج إلى مزيد من الوقت؟', timeUpBody: 'انتهى الوقت. إجاباتك محفوظة. اختر مقدار الوقت الذي تريد إضافته.',
  add2: 'أضف دقيقتين', add4: 'أضف 4 دقائق', add5: 'أضف 5 دقائق',
  offline: 'مشكلة في الاتصال. إجاباتك محفوظة هنا وسيتم حفظها عند عودة الاتصال.',
  submitFailed: 'فشل التسليم. تحقق من اتصالك وحاول مرة أخرى.',
  completedTitle: 'لقد أكملت الاختبار بالفعل',
  completedBody: 'لقد أكملت هذا الاختبار بالفعل. يُسمح لكل حساب بإجراء الاختبار مرة واحدة فقط.',
  viewResults: 'عرض نتيجتك',
  resultsTitle: 'نمطك الاجتماعي', preparedFor: 'أُعدّ لـ', submittedOn: 'تاريخ التسليم',
  distribution: 'توزيع الأنماط', dominant: 'النمط الغالب', letterScores: 'درجات الحروف',
  analytical: 'التحليلي', driving: 'القيادي', amiable: 'الودود', expressive: 'التعبيري',
  points: 'نقطة',
  linkProblem: 'انتهت صلاحية رابط التأكيد أو سبق استخدامه. إن كنت قد أكدت بريدك بالفعل، فسجّل الدخول أدناه.',
};

export const dict = { en, ar };
export type Key = keyof typeof en;

type Ctx = { lang: Lang; dir: 'ltr' | 'rtl'; t: (k: Key) => string; setLang: (l: Lang) => void };
const I18nContext = createContext<Ctx | null>(null);

export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`;
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  }, []);

  const t = useCallback((k: Key) => dict[lang][k], [lang]);
  return (
    <I18nContext.Provider value={{ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t, setLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside LangProvider');
  return ctx;
}
