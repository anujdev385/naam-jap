"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useSettings } from "@/features/settings/settings-context";
import { getSupabase, isCloudConfigured } from "@/lib/supabase/client";
import { lastSyncedAt, pendingChangeCount, runSync } from "@/features/sync/engine";
import { Card, SectionTitle, buttonPrimary, buttonSecondary, inputBase } from "@/components/ui/primitives";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ProfileView() {
  const { t, settings } = useSettings();
  const cloud = isCloudConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let active = true;
    client.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!cloud) return;
    let active = true;
    Promise.all([lastSyncedAt(), pendingChangeCount()]).then(([ts, count]) => {
      if (!active) return;
      setLastSynced(ts);
      setPending(count);
    });
    return () => {
      active = false;
    };
  }, [cloud, syncing, session]);

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const client = getSupabase();
    if (!client) return;
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setFormError(t.profile.invalidEmail);
      return;
    }
    setFormError(null);
    const { error } = await client.auth.signInWithOtp({
      email: value,
      options: { emailRedirectTo: `${window.location.origin}/profile` },
    });
    setNotice(error ? error.message : t.profile.linkSent);
  }

  async function signOut() {
    await getSupabase()?.auth.signOut();
    setNotice(null);
  }

  async function syncNow() {
    setSyncing(true);
    setNotice(null);
    const outcome = await runSync();
    setSyncing(false);
    if (outcome.status === "ok") setNotice(t.profile.syncDone);
    else if (outcome.status === "offline") setNotice(t.profile.syncOffline);
    else if (outcome.status === "signed-out") setNotice(t.profile.guestBody);
    else if (outcome.status === "error") setNotice(t.profile.syncFailed);
  }

  const syncedText = lastSynced ? new Date(lastSynced).toLocaleString(settings.language === "hi" ? "hi-IN" : "en-IN") : t.profile.neverSynced;

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{t.profile.title}</h1>
      </header>

      {!cloud ? (
        <Card className="flex flex-col gap-3">
          <p className="font-medium">{t.profile.guestTitle}</p>
          <p className="text-sm text-muted">{t.profile.notConfigured}</p>
          <p className="text-sm text-muted">{t.profile.guestBody}</p>
        </Card>
      ) : session ? (
        <section aria-labelledby="account-heading" className="flex flex-col gap-3">
          <SectionTitle id="account-heading">{t.profile.signedInAs}</SectionTitle>
          <Card className="flex flex-col gap-5">
            <p className="font-medium break-all">{session.user.email}</p>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted">{t.profile.lastSynced}</span>
                <span className="tabular-nums">{syncedText}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted">{t.profile.pendingChanges}</span>
                <span className="tabular-nums">{pending}</span>
              </div>
            </div>
            {!settings.cloudSync ? <p className="text-sm text-muted">{t.profile.syncOff}</p> : null}
            <div className="flex flex-wrap gap-3">
              <button type="button" className={buttonPrimary} onClick={syncNow} disabled={syncing || !settings.cloudSync}>
                {syncing ? t.profile.syncing : t.profile.syncNow}
              </button>
              <button type="button" className={buttonSecondary} onClick={signOut}>
                {t.profile.signOut}
              </button>
            </div>
          </Card>
        </section>
      ) : (
        <section aria-labelledby="signin-heading" className="flex flex-col gap-3">
          <SectionTitle id="signin-heading">{t.profile.guestTitle}</SectionTitle>
          <Card className="flex flex-col gap-4">
            <p className="text-sm text-muted">{t.profile.guestBody}</p>
            <form onSubmit={sendLink} className="flex flex-col gap-3" noValidate>
              <label htmlFor="profile-email" className="text-sm font-medium">
                {t.profile.emailLabel}
              </label>
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                className={inputBase}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={formError ? true : undefined}
              />
              {formError ? (
                <p role="alert" className="text-sm text-primary-strong">
                  {formError}
                </p>
              ) : null}
              <button type="submit" className={buttonPrimary}>
                {t.profile.sendLink}
              </button>
            </form>
          </Card>
        </section>
      )}

      {notice ? (
        <p role="status" className="text-sm text-muted">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
