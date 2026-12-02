"use client";

/**
 * LossAversionSignInSheet — "Conversion Prompt C (Loss Aversion)"
 *
 * Shows the user's real just-completed session (mode, duration, "just now") and
 * frames signup as not losing it. Honest by construction: no simulated social
 * proof, no fake streak. One rollback line: CHALLENGER_SHARE=0 in variant.ts.
 */

import React, { useEffect, useRef, useState } from "react";
import { X, Check, Loader2, Activity } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  type RuntimePhraseKey,
} from "@/components/resonance/runtime-phrases";
import { useRuntimePhraseResolver } from "@/components/resonance/runtime-phrases-provider";

function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  if (typeof window !== "undefined" && typeof (window as any).gtag === "function") {
    (window as any).gtag("event", name, params);
  }
}

interface LossAversionSignInSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  sessionMode: string;
  localizedSessionMode?: string;
  sessionSeconds: number;
  accentColor?: string;
  locale?: string;
}

const PREFIX = "cpl";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function LossAversionSignInSheet({
  open,
  onOpenChange,
  onSuccess,
  sessionMode,
  localizedSessionMode,
  sessionSeconds,
  accentColor = "#f6743b",
  locale = "en",
}: LossAversionSignInSheetProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [emailOpen, setEmailOpen] = useState(false);
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phrases = useRuntimePhraseResolver(locale);
  const t = (key: RuntimePhraseKey, vars?: Record<string, string | number>) =>
    phrases.resolve(key, vars).text;
  // Preserve the reviewed English Prompt C copy while giving every other
  // locale a typed runtime fallback.
  const sourceDefaults = {
    eyebrow: "✓ SESSION COMPLETE",
    justNow: "just now",
    headline: "Keep tonight's calm.",
    body: "Right now this session lives on this device only. A free account keeps it, and carries every minute after it onto any screen you pick up.",
    google: "Continue with Google",
    googleSub: "One tap. No password.",
    emailAddress: "Email address",
    emailPlaceholder: "Enter your email",
    sendLink: "Send link",
    error: "Something went wrong. Please try again.",
    saveWithEmail: "or save with email",
    notNow: "Not now",
    checkEmail: "Check your email",
    sentLinkTo: "We sent a link to",
    you: "you",
  };
  const localized = (sourceValue: string, key: RuntimePhraseKey) =>
    phrases.locale === "en" ? sourceValue : t(key);
  const completionEyebrow =
    phrases.locale === "en" ? sourceDefaults.eyebrow : `✓ ${t("session.complete")}`;

  useEffect(() => {
    if (open) trackEvent("signin_prompt_view", { variant: "loss_aversion" });
  }, [open]);

  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => {
      setStatus("idle");
      setEmail("");
      setEmailOpen(false);
    }, 300);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(
    () => () => {
      if (swapTimer.current) clearTimeout(swapTimer.current);
    },
    []
  );

  const handleClose = () => onOpenChange(false);

  const handleGoogle = async () => {
    trackEvent("signin_google_clicked", { variant: "loss_aversion" });
    try {
      await signIn.social({ provider: "google", callbackURL: "/" });
      onSuccess?.();
    } catch {
      // Google OAuth redirects; errors are rare here.
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || status === "sending") return;
    setStatus("sending");
    trackEvent("signin_magic_link_sent", { variant: "loss_aversion" });
    try {
      await signIn.magicLink({ email, callbackURL: "/" });
      onSuccess?.();
      swapTimer.current = setTimeout(() => setStatus("sent"), 300);
    } catch {
      setStatus("error");
    }
  };

  const sending = status === "sending";
  const sent = status === "sent";
  const duration = formatDuration(sessionSeconds);
  const CIRC = 100.53;

  return (
    <Sheet
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) handleClose();
      }}
    >
      <SheetContent
        side="bottom"
        className="inset-0 flex items-center justify-center border-0 bg-transparent p-4 shadow-none outline-none"
      >
        <style>{CSS}</style>
        <div className={`${PREFIX}-sheet`} role="dialog" aria-label={t("auth.create_free_account")}>
          <button className={`${PREFIX}-x`} onClick={handleClose} aria-label={t("ui.close")}>
            <X size={17} />
          </button>

          {sent ? (
            <div className={`${PREFIX}-success`}>
              <div className={`${PREFIX}-check-ring`}>
                <Check size={26} />
              </div>
              <h3>{localized(sourceDefaults.checkEmail, "auth.check_email")}</h3>
              <p>
                {localized(sourceDefaults.sentLinkTo, "auth.sent_link_to")} <b>{email.trim() || localized(sourceDefaults.you, "auth.you")}</b>
              </p>
            </div>
          ) : (
            <>
              <div className={`${PREFIX}-card`}>
                <div className={`${PREFIX}-ring-wrap`}>
                  <svg viewBox="0 0 40 40" className={`${PREFIX}-svg`} aria-hidden="true">
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke={accentColor}
                      strokeWidth="2.5"
                      strokeDasharray={`${CIRC} ${CIRC}`}
                      strokeDashoffset="0"
                      strokeLinecap="round"
                      transform="rotate(-90 20 20)"
                    />
                  </svg>
                  <Activity
                    size={13}
                    className={`${PREFIX}-glyph`}
                    style={{ color: accentColor }}
                  />
                </div>
                <div className={`${PREFIX}-card-text`}>
                  <div className={`${PREFIX}-eyebrow`}>{completionEyebrow}</div>
                  <div className={`${PREFIX}-mode`}>
                    {localizedSessionMode ?? sessionMode}
                  </div>
                  <div className={`${PREFIX}-meta`}>
                    <span className={`${PREFIX}-dur`}>{duration}</span>
                    <span className={`${PREFIX}-dot`} aria-hidden="true">
                      ·
                    </span>
                    <span>{localized(sourceDefaults.justNow, "auth.just_now")}</span>
                  </div>
                </div>
              </div>

              <h2 className={`${PREFIX}-title`}>{localized(sourceDefaults.headline, "auth.save_progress_question")}</h2>
              <p className={`${PREFIX}-sub`}>{localized(sourceDefaults.body, "auth.local_only")}</p>

              <button className={`${PREFIX}-google`} onClick={handleGoogle}>
                <svg viewBox="0 0 24 24" className={`${PREFIX}-g-logo`} aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span className={`${PREFIX}-g-text`}>
                  <span className={`${PREFIX}-g-label`}>{localized(sourceDefaults.google, "auth.continue_google")}</span>
                  <span className={`${PREFIX}-g-sub`}>{localized(sourceDefaults.googleSub, "auth.one_tap_no_password")}</span>
                </span>
              </button>

              <div className={`${PREFIX}-email-wrap${emailOpen ? " open" : ""}`}>
                <form className={`${PREFIX}-email-row`} onSubmit={handleMagicLink}>
                  <input
                    className={`${PREFIX}-email-input`}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={localized(sourceDefaults.emailPlaceholder, "auth.enter_email")}
                    aria-label={localized(sourceDefaults.emailAddress, "auth.email_address")}
                    required
                  />
                  <button
                    className={`${PREFIX}-magic`}
                    type="submit"
                    disabled={sending || !email.trim()}
                  >
                    {sending ? (
                      <Loader2 size={15} className={`${PREFIX}-spin`} />
                    ) : (
                      localized(sourceDefaults.sendLink, "auth.send_link")
                    )}
                  </button>
                </form>
                {status === "error" && (
                  <p className={`${PREFIX}-err`}>{localized(sourceDefaults.error, "auth.something_went_wrong")}</p>
                )}
              </div>

              <button
                className={`${PREFIX}-email-link`}
                onClick={() => setEmailOpen((v) => !v)}
                aria-expanded={emailOpen}
              >
                <span className={`${PREFIX}-u`}>{localized(sourceDefaults.saveWithEmail, "auth.save_with_email")}</span>
              </button>
              <button className={`${PREFIX}-dismiss`} onClick={handleClose}>
                {localized(sourceDefaults.notNow, "auth.not_now")}
              </button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

const CSS = `
.${PREFIX}-sheet{
  --cream:#fbeede;--cream-80:rgba(251,238,222,0.82);--cream-58:rgba(251,238,222,0.58);
  --cream-40:rgba(251,238,222,0.40);--cream-26:rgba(251,238,222,0.26);
  --coral:#f6743b;--line:rgba(255,255,255,0.10);
  --ease:cubic-bezier(0.22,1,0.36,1);
  position:relative;width:min(362px,calc(100vw - 32px));
  background:rgba(44,29,20,0.72);
  -webkit-backdrop-filter:blur(28px) saturate(1.2);backdrop-filter:blur(28px) saturate(1.2);
  border:1px solid var(--line);border-radius:30px;color:var(--cream);
  padding:44px 28px 22px;
  font-family:var(--font-sans),"Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  box-shadow:0 36px 90px -20px rgba(0,0,0,0.6),0 0 50px 0 rgba(255,133,158,0.14),inset 0 1px 0 rgba(255,255,255,0.07);
}
.${PREFIX}-x{position:absolute;top:14px;right:16px;width:28px;height:28px;border:none;background:none;color:var(--cream-40);cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:50%;transition:color .2s,background .2s;}
.${PREFIX}-x:hover{color:var(--cream-80);background:rgba(255,255,255,0.08);}

.${PREFIX}-card{display:flex;align-items:center;gap:14px;background:rgba(29,19,13,0.55);border:1px solid var(--line);border-radius:18px;padding:14px 16px;margin:0 0 20px;}
.${PREFIX}-ring-wrap{position:relative;width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center;}
.${PREFIX}-svg{position:absolute;top:0;left:0;width:44px;height:44px;}
.${PREFIX}-glyph{position:relative;z-index:1;}
.${PREFIX}-card-text{flex:1;min-width:0;}
.${PREFIX}-eyebrow{font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--cream-40);margin:0 0 3px;}
.${PREFIX}-mode{font-size:15px;font-weight:600;color:var(--cream);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;}
.${PREFIX}-meta{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--cream-58);margin-top:4px;}
.${PREFIX}-dur{font-variant-numeric:tabular-nums;font-weight:500;}
.${PREFIX}-dot{opacity:0.5;}

.${PREFIX}-title{font-size:23px;font-weight:600;letter-spacing:-0.015em;line-height:1.14;margin:0 0 10px;color:var(--cream);text-wrap:balance;}
.${PREFIX}-sub{font-size:14px;line-height:1.55;color:var(--cream-58);margin:0 0 21px;text-wrap:pretty;}

.${PREFIX}-google{width:100%;min-height:54px;border-radius:999px;border:none;cursor:pointer;background:#fff;color:#241a13;font-family:inherit;font-size:14.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:11px;padding:0 20px;transition:transform .18s var(--ease),box-shadow .2s,filter .2s;}
.${PREFIX}-google:hover{filter:brightness(1.04);transform:translateY(-1px);box-shadow:0 10px 24px -10px rgba(0,0,0,0.55);}
.${PREFIX}-g-logo{width:18px;height:18px;flex:none;}
.${PREFIX}-g-text{display:flex;flex-direction:column;align-items:flex-start;}
.${PREFIX}-g-label{font-size:14.5px;font-weight:600;line-height:1.2;}
.${PREFIX}-g-sub{font-size:11.5px;font-weight:400;color:#5c4033;line-height:1.2;}

.${PREFIX}-email-wrap{overflow:hidden;max-height:0;opacity:0;transition:max-height .4s var(--ease),opacity .3s var(--ease),margin .4s var(--ease);}
.${PREFIX}-email-wrap.open{max-height:140px;opacity:1;margin-top:12px;}
.${PREFIX}-email-row{display:flex;gap:8px;}
.${PREFIX}-email-input{flex:1;min-width:0;height:46px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,0.05);color:var(--cream);font-family:inherit;font-size:14px;padding:0 18px;outline:none;transition:border-color .2s;}
.${PREFIX}-email-input::placeholder{color:var(--cream-40);}
.${PREFIX}-email-input:focus{border-color:rgba(255,255,255,0.32);}
.${PREFIX}-magic{height:46px;border-radius:999px;border:none;cursor:pointer;background:var(--coral);color:#241006;font-family:inherit;font-weight:600;font-size:13.5px;padding:0 16px;white-space:nowrap;display:flex;align-items:center;justify-content:center;transition:filter .2s,transform .18s var(--ease);}
.${PREFIX}-magic:hover:not(:disabled){filter:brightness(1.05);transform:translateY(-1px);}
.${PREFIX}-magic:disabled{opacity:.55;cursor:default;}
.${PREFIX}-err{font-size:12px;color:#ff9e7a;text-align:center;margin:10px 0 0;}

.${PREFIX}-email-link{display:block;width:100%;text-align:center;background:none;border:none;cursor:pointer;font-family:inherit;font-size:13px;color:var(--cream-58);margin-top:14px;padding:6px 0;transition:color .2s;}
.${PREFIX}-email-link:hover{color:var(--cream);}
.${PREFIX}-u{position:relative;}
.${PREFIX}-u::after{content:"";position:absolute;left:50%;right:50%;bottom:-2px;height:1px;background:currentColor;transition:left .25s,right .25s;}
.${PREFIX}-email-link:hover .${PREFIX}-u::after{left:0;right:0;}
.${PREFIX}-dismiss{display:block;width:100%;text-align:center;background:none;border:none;cursor:pointer;font-family:inherit;font-size:12px;color:var(--cream-26);margin-top:12px;padding:4px 0;transition:color .2s;}
.${PREFIX}-dismiss:hover{color:var(--cream-58);}

.${PREFIX}-success{display:flex;flex-direction:column;align-items:center;text-align:center;padding:14px 0 6px;}
.${PREFIX}-check-ring{width:58px;height:58px;border-radius:50%;background:#46d39b;display:flex;align-items:center;justify-content:center;color:#241006;box-shadow:0 12px 30px -10px rgba(70,211,155,0.45);margin-bottom:18px;}
.${PREFIX}-success h3{font-size:21px;font-weight:600;letter-spacing:-0.015em;color:var(--cream);margin:0 0 9px;}
.${PREFIX}-success p{font-size:14px;line-height:1.5;color:var(--cream-58);margin:0;}
.${PREFIX}-success p b{color:var(--cream-80);font-weight:600;}

.${PREFIX}-spin{animation:${PREFIX}-spin .8s linear infinite;}
@keyframes ${PREFIX}-spin{to{transform:rotate(360deg);}}
@media (prefers-reduced-motion:reduce){
  .${PREFIX}-spin{animation:none;}
}
`;
