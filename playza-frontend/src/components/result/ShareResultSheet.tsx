import { useEffect, useMemo, useState } from "react";
import { MdShare, MdDownload, MdContentCopy, MdCheck } from "react-icons/md";
import { FaWhatsapp, FaTwitter, FaFacebook, FaTelegram } from "react-icons/fa";
import { useAuth } from "@/context/auth";
import { SheetModal } from "@/components/profile/ProfileUI";
import { renderResultPoster } from "./posterRenderer";
import { buildShareText, type ResultData } from "./resultTypes";

const FILE_NAME = "playza-result.jpg";

// Shares the result as an IMAGE (with the Playza logo and a short write-up). On phones the system share sheet
// sends the picture straight to WhatsApp, Instagram, Facebook, X, Telegram and so on. Where the browser can't
// share files (most desktops) the picture can be saved, and the message shared as a link.
export default function ShareResultSheet({ data, onClose }: { data: ResultData; onClose: () => void }) {
  const { user } = useAuth();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const link = useMemo(() => {
    const base = window.location.origin;
    return user?.referralCode ? `${base}/registration?referral_code=${user.referralCode}` : base;
  }, [user?.referralCode]);
  const text = buildShareText(data, link);
  const textNoLink = buildShareText(data, "");

  const dataKey = JSON.stringify({ ...data, playerName: data.playerName ?? user?.username });
  useEffect(() => {
    let alive = true;
    let objUrl: string | null = null;
    renderResultPoster(JSON.parse(dataKey) as ResultData)
      .then((b) => { if (!alive) return; objUrl = URL.createObjectURL(b); setBlob(b); setUrl(objUrl); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; if (objUrl) URL.revokeObjectURL(objUrl); };
  }, [dataKey]);

  const file = useMemo(() => (blob ? new File([blob], FILE_NAME, { type: "image/jpeg" }) : null), [blob]);
  const canShareFile = !!file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  const canShareText = typeof navigator.share === "function";

  const nativeShare = async () => {
    try {
      if (file && canShareFile) await navigator.share({ files: [file], text, title: "My Playza result" });
      else await navigator.share({ text: textNoLink, url: link, title: "My Playza result" });
    } catch { /* closed without sharing */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };

  const enc = encodeURIComponent;
  const socials = [
    { label: "WhatsApp", Icon: FaWhatsapp, color: "#25D366", href: `https://wa.me/?text=${enc(text)}` },
    { label: "X", Icon: FaTwitter, color: "#1DA1F2", href: `https://twitter.com/intent/tweet?text=${enc(textNoLink)}&url=${enc(link)}` },
    { label: "Facebook", Icon: FaFacebook, color: "#1877F2", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(link)}&quote=${enc(textNoLink)}` },
    { label: "Telegram", Icon: FaTelegram, color: "#0088cc", href: `https://t.me/share/url?url=${enc(link)}&text=${enc(textNoLink)}` },
  ];
  const btn = "flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-black active:scale-[0.98]";

  return (
    <SheetModal title="Share your result" onClose={onClose}>
      <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-white/15 dark:bg-slate-800" style={{ aspectRatio: "4 / 5" }}>
        {url ? <img src={url} alt="Your result, ready to share" className="h-full w-full object-contain" /> : (
          <div className="flex h-full items-center justify-center text-sm font-bold text-slate-600 dark:text-slate-300">
            {failed ? "Couldn't make the image" : <span className="size-8 animate-spin rounded-full border-[3px] border-[#2f5bff] border-t-transparent" />}
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2.5">
        {(canShareFile || canShareText) && (
          <button onClick={nativeShare} disabled={!url && !canShareText} className={`${btn} w-full bg-[#2f5bff] text-white disabled:opacity-50`}>
            <MdShare className="text-lg" /> Share
          </button>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          {url ? (
            <a href={url} download={FILE_NAME} className={`${btn} border border-slate-300 text-slate-900 dark:border-white/20 dark:text-white`}><MdDownload className="text-lg" /> Save image</a>
          ) : <span className={`${btn} border border-slate-200 text-slate-500 opacity-60 dark:border-white/15 dark:text-slate-400`}><MdDownload className="text-lg" /> Save image</span>}
          <button onClick={copy} className={`${btn} border border-slate-300 text-slate-900 dark:border-white/20 dark:text-white`}>
            {copied ? <><MdCheck className="text-lg text-emerald-600" /> Copied</> : <><MdContentCopy className="text-lg" /> Copy text</>}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2.5">
        {socials.map(({ label, Icon, color, href }) => (
          <a key={label} href={href} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 py-3 active:scale-[0.97] dark:border-white/15">
            <Icon className="text-2xl" style={{ color }} />
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{label}</span>
          </a>
        ))}
      </div>
    </SheetModal>
  );
}