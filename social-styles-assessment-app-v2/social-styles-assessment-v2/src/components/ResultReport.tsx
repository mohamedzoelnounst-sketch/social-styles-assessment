'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useI18n } from '@/lib/i18n';
import { LETTERS, dominantQuadrant, quadrantDistribution, type Scores } from '@/lib/scoring';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sliceLabel = (p: any) => {
  if (!(p.percent > 0.06)) return null;
  const r = p.outerRadius * 0.62, a = (-p.midAngle * Math.PI) / 180;
  return (
    <text x={p.cx + r * Math.cos(a)} y={p.cy + r * Math.sin(a)} fill="#000" textAnchor="middle"
          dominantBaseline="central" fontSize={16} fontWeight={700}>{`${Math.round(p.percent * 100)}%`}</text>
  );
};

const COLORS = { analytical: '#5aa9ff', driving: '#3ddc97', amiable: '#f5b942', expressive: '#c58bff' } as const;

export default function ResultReport({ scores, name, submittedAt }: { scores: Scores; name?: string; submittedAt?: string }) {
  const { t, lang } = useI18n();
  const dist = quadrantDistribution(scores);
  const top = dominantQuadrant(scores);
  const nf = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en', { maximumFractionDigits: 1 });
  const data = dist.map((d) => ({ ...d, name: t(d.key) }));

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('resultsTitle')}</h1>
      <p className="mt-2 text-sm text-muted">
        {name && <>{t('preparedFor')} <span className="font-semibold text-paper">{name}</span></>}
        {name && submittedAt && ' · '}
        {submittedAt && <>{t('submittedOn')} {new Date(submittedAt).toLocaleDateString(lang === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' })}</>}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
          <h2 className="text-lg font-bold">{t('distribution')}</h2>
          <div className="mt-2 h-[340px] w-full sm:h-[420px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="92%"
                     startAngle={90} endAngle={-270} stroke="#0d0f0e" strokeWidth={3}
                     label={sliceLabel} labelLine={false}>
                  {data.map((d) => <Cell key={d.key} fill={COLORS[d.key]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v} ${t('points')}`, n]}
                         contentStyle={{ background: '#151817', border: '1px solid #252a27', borderRadius: 12, color: '#eceeed' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{t('dominant')}</p>
            <p className="mt-1 text-3xl font-extrabold" style={{ color: COLORS[top] }}>{t(top)}</p>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <ul className="space-y-3">
              {[...dist].sort((a, b) => b.value - a.value).map((d) => (
                <li key={d.key} className="flex items-center gap-3">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-sm" style={{ background: COLORS[d.key] }} />
                  <span className="flex-1 font-semibold">{t(d.key)}
                    <span className="ms-2 text-xs font-normal text-muted" dir="ltr">{d.letters.join(' + ')}</span>
                  </span>
                  <span className="font-bold tabular-nums">{nf.format(d.percent)}%</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-sm text-muted">{t('letterScores')}</h2>
            <div className="mt-3 grid grid-cols-4 gap-2" dir="ltr">
              {LETTERS.map((l) => (
                <div key={l} className="rounded-xl bg-raised py-3 text-center">
                  <p className="text-xs font-bold text-accent">{l}</p>
                  <p className="text-2xl font-extrabold tabular-nums">{scores[l]}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
