"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { createProfile, getProfile, serverProfile, signOut, subscribeProfile, syncProfile } from "@/lib/online/client";
import { AVATARS, Name, Username, type AvatarId } from "@/lib/online/shared";
import { Avatar, AVATAR_LABEL } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";

// First visit: "who are you?" (name + username) before the menu. Also shows who's playing, with a way out.

export function useProfile() {
  return useSyncExternalStore(subscribeProfile, getProfile, serverProfile);
}

/** True after mount. Before that we don't know if there's a saved profile (it lives in this browser). */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function ProfileGate() {
  const profile = useProfile();
  const mounted = useMounted();
  useEffect(() => { void syncProfile(); }, []);
  if (!mounted || profile) return null;
  return <Welcome />;
}

function Welcome() {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState<AvatarId>(AVATARS[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Name.safeParse(name);
    if (!n.success) return setError(`Name: ${n.error.issues[0]?.message ?? "invalid"}`);
    const u = Username.safeParse(username);
    if (!u.success) return setError(`Username: ${u.error.issues[0]?.message ?? "invalid"}`);
    setBusy(true);
    setError(null);
    const r = await createProfile(n.data, u.data, avatar);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (!r.online) setNote("Leaderboard is offline right now. You're saved here and we'll sign you up automatically later.");
  };

  return (
    <div className="fixed inset-0 z-50 flex overflow-y-auto bg-bg/90 p-4" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <form onSubmit={submit} className="m-auto flex w-[min(460px,100%)] flex-col gap-4 border-4 border-outline bg-surface p-6 shadow-pixel">
        <div className="flex items-center gap-4">
          <Avatar id={avatar} scale={4} walk />
          <div>
            <h2 id="welcome-title" className="font-display text-2xl text-accent">new admission</h2>
            <p className="text-ink-muted">Fill your form, fresher. Your username shows on the global leaderboard <Icon name="trophy" /></p>
          </div>
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-display text-sm">Your name</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="Riya Sharma"
            className="border-4 border-outline bg-bg px-3 py-2 text-lg outline-none focus:border-focus"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-display text-sm">Username</span>
          <div className="flex items-center border-4 border-outline bg-bg focus-within:border-focus">
            <span className="pl-3 text-ink-muted">@</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
              maxLength={16}
              placeholder="riya_tops"
              className="w-full bg-transparent px-1 py-2 text-lg outline-none"
            />
          </div>
          <span className="text-xs text-ink-muted">3–16 characters: a–z, 0–9 and _ · this is public</span>
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="font-display text-sm">Pick your character</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Character">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={avatar === a}
                title={AVATAR_LABEL[a]}
                onClick={() => setAvatar(a)}
                className={`flex flex-col items-center border-4 p-1 shadow-pixel-sm ${avatar === a ? "border-accent bg-surface-raised" : "border-outline bg-bg"}`}
              >
                <Avatar id={a} scale={2} walk={avatar === a} />
                <span className="text-[10px] leading-tight text-ink-muted">{AVATAR_LABEL[a]}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {error && <p className="text-danger" role="alert">{error}</p>}
        {note && <p className="text-warn" role="status">{note}</p>}
        <button
          type="submit"
          disabled={busy || note !== null}
          className="border-4 border-outline bg-accent px-4 py-2 font-display text-lg text-outline shadow-pixel-sm disabled:opacity-50"
        >
          {busy ? "checking…" : "Enroll ▶"}
        </button>
        <p className="text-center text-xs text-ink-muted">No password, no email. Saved in this browser only.</p>
      </form>
    </div>
  );
}

/** "@username" in the menu header, with sign-out (start over with a new name). */
export function PlayerChip() {
  const profile = useProfile();
  const mounted = useMounted();
  if (!mounted || !profile) return null;
  return (
    <div className="flex items-center gap-3 border-4 border-outline bg-surface px-3 py-1 shadow-pixel-sm">
      <Avatar id={profile.avatar} scale={1.5} />
      <span className="font-display text-sm">{profile.name}</span>
      <span className="font-num text-lg text-accent">@{profile.username}</span>
      {!profile.token && <span className="text-xs text-warn" title="Will sign up once the leaderboard is online">offline</span>}
      <button
        type="button"
        onClick={() => { if (window.confirm("Sign out? Your username stays reserved, but this browser forgets it.")) signOut(); }}
        className="text-xs text-ink-muted underline hover:text-ink"
      >
        sign out
      </button>
    </div>
  );
}
