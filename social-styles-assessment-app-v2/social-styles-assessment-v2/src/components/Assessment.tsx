'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useI18n } from '@/lib/i18n';
import Modal from './Modal';

export type Question = {
  id: number;
  option1_text: string; option1_letter: string;
  option2_text: string; option2_letter: string;
};
type Initial = { server_now: string; deadline_at: string; answers: Record<string, number> };

const TOTAL = 30;
// Postgres returns microsecond timestamps; trim to milliseconds so every browser (incl. Safari) parses them.
const parseTs = (v: string) => Date.parse(v.replace(/(\.\d{3})\d+/, '$1'));
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export default function Assessment({ questions, initial }: { questions: Question[]; initial: Initial }) {
  const { t } = useI18n();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  // ---- Timer: the deadline is owned by the database; the browser only displays it. ----
  // offset = (server clock - browser clock) so a wrong device clock cannot shorten/extend the exam.
  const offset = useRef(parseTs(initial.server_now) - Date.now());
  const [deadline, setDeadline] = useState(() => parseTs(initial.deadline_at));
  const [remaining, setRemaining] = useState(() => parseTs(initial.deadline_at) - (Date.now() + offset.current));
  const [extending, setExtending] = useState(false);

  useEffect(() => {
    const tick = () => setRemaining(deadline - (Date.now() + offset.current));
    tick();
    const id = setInterval(tick, 250);                       // exactly one interval per deadline value
    document.addEventListener('visibilitychange', tick);     // background tabs throttle timers: recompute on return
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [deadline]);
  const expired = remaining <= 0;

  // ---- Answers: local state mirrors the DB; every change is saved immediately, in order. ----
  const initialAnswers = useMemo(
    () => Object.fromEntries(Object.entries(initial.answers).map(([k, v]) => [Number(k), Number(v)])) as Record<number, number>,
    [initial.answers],
  );
  const [answers, setAnswers] = useState<Record<number, number>>(initialAnswers);
  const answersRef = useRef(answers);
  const savedRef = useRef<Record<number, number>>({ ...initialAnswers });
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const [connError, setConnError] = useState(false);
  const [idx, setIdx] = useState(() => {
    const i = questions.findIndex((q) => !initialAnswers[q.id]);
    return i === -1 ? 0 : i;
  });

  const saveOne = useCallback(async (qid: number): Promise<boolean> => {
    const opt = answersRef.current[qid];
    if (!opt || savedRef.current[qid] === opt) return true;
    try {
      const { error } = await supabase.rpc('save_answer', { p_question_id: qid, p_option: opt });
      if (error) {
        const m = error.message || '';
        if (m.includes('already_completed')) { router.replace('/completed'); return false; }
        if (!m.includes('time_expired')) setConnError(true);
        return false;
      }
    } catch { setConnError(true); return false; }
    savedRef.current[qid] = opt;
    setConnError(false);
    return true;
  }, [supabase, router]);

  const flushAll = useCallback(async (): Promise<boolean> => {
    await chain.current;
    let ok = true;
    for (const q of questions) ok = (await saveOne(q.id)) && ok;
    return ok;
  }, [questions, saveOne]);

  const choose = (qid: number, opt: 1 | 2) => {
    if (expired || submitting) return;
    answersRef.current = { ...answersRef.current, [qid]: opt };
    setAnswers(answersRef.current);
    chain.current = chain.current.then(() => saveOne(qid));   // serial queue => last click always wins
  };

  // Reconnect: push anything unsaved.
  useEffect(() => {
    const on = () => { void flushAll(); };
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [flushAll]);

  // Accidental navigation / tab close.
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [done]);

  // ---- Server resync (another tab extended time, or our clock estimate was off) ----
  const resync = useCallback(async () => {
    const { data } = await supabase.rpc('get_my_state');
    if (!data) return;
    if (data.attempt?.status === 'completed') { router.replace('/completed'); return; }
    offset.current = parseTs(data.server_now) - Date.now();
    setDeadline(parseTs(data.attempt.deadline_at));
  }, [supabase, router]);

  const extend = async (minutes: 2 | 4 | 5) => {
    if (extending) return;
    setExtending(true);
    const { data, error } = await supabase.rpc('extend_attempt', { p_minutes: minutes });
    if (error) await resync(); else setDeadline(parseTs(data as string));
    setExtending(false);
    void flushAll();
  };

  // ---- Submit: double-click safe (ref guard here, row lock + idempotence in the DB) ----
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const answeredCount = Object.keys(answers).length;
  const complete = answeredCount === TOTAL;

  const submit = async () => {
    if (submittingRef.current || !complete) return;
    submittingRef.current = true; setSubmitting(true); setSubmitError(false);
    const saved = await flushAll();
    if (saved) {
      const { error } = await supabase.rpc('submit_assessment');
      if (!error || error.message.includes('already_completed')) {
        setDone(true); router.replace('/results'); return;
      }
      if (error.message.includes('time_expired')) { setConfirming(false); await resync(); }
      else setSubmitError(true);
    } else setSubmitError(true);
    submittingRef.current = false; setSubmitting(false);
  };

  const q = questions[idx];
  const urgent = remaining < 60_000;
  const low = remaining < 5 * 60_000;

  return (
    <div className="mx-auto max-w-3xl">
      {/* progress + timer */}
      <div className="sticky top-0 z-10 -mx-5 border-b border-line bg-black/90 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            {answeredCount} / {TOTAL} {t('answered')}
          </p>
          <p className={`rounded-lg border px-3 py-1 text-lg font-bold tabular-nums ${
            urgent ? 'border-danger text-danger' : low ? 'border-warn text-warn' : 'border-line text-paper'}`}
             dir="ltr" aria-label={t('timeLeft')} suppressHydrationWarning>
            {mmss(remaining)}
          </p>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-accent transition-all duration-300" style={{ width: `${(answeredCount / TOTAL) * 100}%` }} />
        </div>
      </div>

      {connError && <p role="alert" className="mt-4 rounded-xl border border-warn/50 bg-warn/10 p-3 text-sm text-warn">{t('offline')}</p>}

      {/* question */}
      <section className="mt-8" aria-live="polite">
        <p className="text-sm text-muted">{t('question')} {idx + 1} {t('of')} {TOTAL}</p>
        <div role="radiogroup" aria-label={`${t('question')} ${idx + 1}`} className="mt-4 space-y-3">
          {([1, 2] as const).map((n) => {
            const text = n === 1 ? q.option1_text : q.option2_text;
            const letter = n === 1 ? q.option1_letter : q.option2_letter;
            const selected = answers[q.id] === n;
            return (
              <button key={n} type="button" role="radio" aria-checked={selected}
                      onClick={() => choose(q.id, n)} disabled={expired || submitting}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-start transition-colors
                        ${selected ? 'border-accent bg-accent/10' : 'border-line bg-surface hover:border-[#3a413d]'}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold
                  ${selected ? 'bg-accent text-black' : 'bg-raised text-muted'}`} dir="ltr">{letter}</span>
                <span lang="ar" dir="rtl" className="flex-1 text-[19px] leading-relaxed">{text}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* navigation */}
      <div className="mt-8 flex items-center justify-between gap-3">
        <button className="btn btn-ghost" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
          <span className="rtl:rotate-180" aria-hidden>‹</span> {t('prev')}
        </button>
        {idx < TOTAL - 1 ? (
          <button className="btn btn-primary" onClick={() => setIdx((i) => Math.min(TOTAL - 1, i + 1))}>
            {t('next')} <span className="rtl:rotate-180" aria-hidden>›</span>
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => setConfirming(true)} disabled={!complete || expired || submitting}>
            {t('submit')}
          </button>
        )}
      </div>

      {/* question map + submit */}
      <div className="mt-10 border-t border-line pt-6">
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10" dir="ltr">
          {questions.map((x, i) => (
            <button key={x.id} onClick={() => setIdx(i)} aria-label={`${t('question')} ${i + 1}`}
                    className={`h-10 rounded-lg border text-sm font-semibold tabular-nums transition-colors
                      ${i === idx ? 'border-accent text-accent' : answers[x.id] ? 'border-accent-dim bg-accent/10 text-paper' : 'border-line text-muted'}`}>
              {i + 1}
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button className="btn btn-primary" onClick={() => setConfirming(true)} disabled={!complete || expired || submitting}>
            {submitting ? t('submitting') : t('submit')}
          </button>
          {!complete && <p className="text-sm text-muted">{t('needAll')}</p>}
        </div>
      </div>

      {confirming && !expired && (
        <Modal title={t('confirmTitle')}>
          <p className="mt-2 text-muted">{t('confirmBody')}</p>
          {submitError && <p role="alert" className="mt-3 text-sm text-danger">{t('submitFailed')}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={submit} disabled={submitting} autoFocus>
              {submitting ? t('submitting') : t('confirmSubmit')}
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={submitting}>{t('cancel')}</button>
          </div>
        </Modal>
      )}

      {expired && !submitting && (
        <Modal title={t('timeUpTitle')}>
          <p className="mt-2 text-muted">{t('timeUpBody')}</p>
          <div className="mt-6 grid gap-3">
            {([2, 4, 5] as const).map((m, i) => (
              <button key={m} className="btn btn-ghost justify-between" onClick={() => extend(m)} disabled={extending} autoFocus={i === 0}>
                {t(m === 2 ? 'add2' : m === 4 ? 'add4' : 'add5')}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
