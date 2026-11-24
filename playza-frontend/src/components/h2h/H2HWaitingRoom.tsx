import { useLocation, useNavigate } from 'react-router';
import { useToast } from '@/context/toast';
import { Share2 } from 'lucide-react';
import { ZASymbol } from '@/components/currency/ZASymbol';
import { useH2HMutations, type GameType } from '@/hooks/h2h/useH2H';

interface WaitingRoomProps {
  gameType: GameType;
  room: {
    id?: string;
    code?: string;
    stake?: number | string;
    host?: {
      username?: string;
      avatar_url?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
}

const H2HWaitingRoom = ({ room, gameType }: WaitingRoomProps) => {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const isQuickMatch = location.state?.quickMatch;
  const { cancelRoom } = useH2HMutations(gameType);

  const handleShare = () => {
    const joinUrl = `${window.location.origin}/h2h/${gameType}?join=${room.code}`;
    const text = `Join my H2H battle on Playza! Room Code: ${room.code} \nLink: ${joinUrl}`;
    if (navigator.share) {
      navigator.share({
        title: 'Playza H2H Battle',
        text: text,
        url: joinUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleAbort = async () => {
    try {
      if (room.id) {
        await cancelRoom.mutateAsync(room.id);
        toast.success("Match cancelled.");
      }
      navigate('/h2h');
    } catch {
      navigate('/h2h');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto px-4 py-8 flex flex-col items-center">
      <div className="text-center mb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-3 py-1 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
          {isQuickMatch ? 'Finding an opponent' : 'Waiting for your friend'}
        </span>
        <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          {isQuickMatch ? 'Looking for a player…' : 'Room ready'}
        </h1>
      </div>

      {!isQuickMatch && (
        <div className="w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm p-5 text-center mb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Room code</p>
          <p className="mt-2 font-mono text-4xl font-black tracking-[0.25em] text-slate-900 dark:text-white">{room.code}</p>
          <button onClick={handleShare} className="mt-4 w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black flex items-center justify-center gap-2 active:scale-[0.98]">
            <Share2 size={16} /> Share invite
          </button>
        </div>
      )}

      <div className="w-full grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-4 text-center">
          <img alt="" loading="lazy" className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 object-cover" src={room.host?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${room.host?.username || 'host'}`} />
          <p className="mt-2 font-bold text-slate-900 dark:text-white truncate">{room.host?.username || "You"}</p>
          <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-bold text-slate-500"><ZASymbol className="text-xs" />{room.stake}</p>
        </div>
        <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/15 p-4 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
            <span className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="mt-2 font-bold text-slate-500">Searching…</p>
          <p className="mt-0.5 text-sm font-medium text-slate-400">Opponent</p>
        </div>
      </div>

      <button onClick={handleAbort} disabled={cancelRoom.isPending}
        className="mt-6 h-12 px-8 rounded-2xl border border-slate-300 dark:border-white/15 font-bold text-slate-600 dark:text-slate-300 hover:text-red-600 hover:border-red-300 disabled:opacity-50 active:scale-[0.98]">
        {cancelRoom.isPending ? 'Cancelling…' : 'Cancel match'}
      </button>
    </div>
  );
};

export default H2HWaitingRoom;