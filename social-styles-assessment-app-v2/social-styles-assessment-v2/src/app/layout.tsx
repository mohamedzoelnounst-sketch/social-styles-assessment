import './globals.css';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { Manrope, IBM_Plex_Sans_Arabic } from 'next/font/google';
import { LangProvider, type Lang } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/server';
import Header from '@/components/Header';

const latin = Manrope({ subsets: ['latin'], variable: '--font-latin', display: 'swap' });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-arabic', display: 'swap',
});

export const metadata: Metadata = {
  title: 'Social Styles Assessment',
  description: 'Social Styles at Work Place – the الأنماط الاجتماعية assessment.',
};
export const viewport: Viewport = { themeColor: '#000000' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang: Lang = cookies().get('lang')?.value === 'en' ? 'en' : 'ar';
  const { data: { user } } = await createClient().auth.getUser();

  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`${latin.variable} ${arabic.variable}`}>
      <body>
        <LangProvider initial={lang}>
          <Header signedIn={!!user} />
          <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-6 sm:px-8">{children}</main>
        </LangProvider>
      </body>
    </html>
  );
}
