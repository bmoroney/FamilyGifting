import { useEffect, useState } from 'react';
import type { Participant } from '../types';
import { getAdminOverview, resetGame, type AdminPerson } from '../lib/api';
import { isListDone } from '../rules';

interface AdminPanelProps {
    password: string;
    participants: Participant[];
    onClose: () => void;
    onAuthFailed: () => void; // wrong or expired password
    onReset: () => void;
}

/** Everyone's pick and wish list, for the organizer. */
export function AdminPanel({ password, participants, onClose, onAuthFailed, onReset }: AdminPanelProps) {
    const [people, setPeople] = useState<AdminPerson[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reload, setReload] = useState(0);

    useEffect(() => {
        let cancelled = false;
        getAdminOverview(password)
            .then(res => { if (!cancelled) setPeople(res.people); })
            .catch(err => {
                if (cancelled) return;
                if ((err as Error).message === 'Wrong password') onAuthFailed();
                else setError((err as Error).message);
            });
        return () => { cancelled = true; };
    }, [password, reload, onAuthFailed]);

    const nameOf = (id: string | null) => participants.find(p => p.id === id)?.name ?? '';
    const imageOf = (id: string) => participants.find(p => p.id === id)?.image;

    const handleReset = async () => {
        if (!confirm('DANGER: This deletes ALL picks for EVERYONE this year. Wish lists are kept. Are you sure?')) return;
        try {
            await resetGame(password);
            onReset();
            setReload(r => r + 1);
        } catch (err) {
            alert('Error resetting: ' + (err as Error).message);
        }
    };

    const spun = people?.filter(p => p.receiver_id).length ?? 0;
    const listsDone = people?.filter(p => isListDone(p.ideas)).length ?? 0;

    return (
        <section className="w-full flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="title-glow text-4xl">👑 Admin</h2>
                <div className="flex gap-2">
                    <button onClick={() => setReload(r => r + 1)} className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-sm font-bold">🔄 Refresh</button>
                    <button onClick={onClose} className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-sm font-bold">✕ Close</button>
                </div>
            </div>

            {error && <p className="card text-red-300">{error}</p>}
            {!people && !error && <p className="title-glow text-2xl animate-pulse">Checking Santa's list...</p>}

            {people && (
                <>
                    <div className="flex gap-2 justify-center">
                        <span className="px-3 py-1.5 rounded-full bg-white/10 border border-christmas-gold/40 font-bold">🎡 {spun} of {people.length} spun</span>
                        <span className="px-3 py-1.5 rounded-full bg-white/10 border border-christmas-gold/40 font-bold">📝 {listsDone} of {people.length} lists done</span>
                    </div>

                    <ul className="flex flex-col gap-3">
                        {people.map(p => (
                            <li key={p.id} className="card p-3 text-left">
                                <div className="flex items-center gap-3">
                                    <img src={imageOf(p.id)} alt="" className="w-12 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-bold text-lg leading-tight">
                                            {p.name}
                                            <span className="text-christmas-cream/60 font-normal"> → </span>
                                            {p.receiver_id ? (
                                                <span className="text-christmas-gold">{nameOf(p.receiver_id)}</span>
                                            ) : (
                                                <span className="text-christmas-cream/60 font-normal italic">hasn't spun yet</span>
                                            )}
                                        </p>
                                        {p.ideas.some(i => i.trim()) ? (
                                            <p className="text-sm text-christmas-cream/80 break-words">
                                                📝 {p.ideas.filter(i => i.trim()).join(' · ')}
                                                {!isListDone(p.ideas) && <span className="text-red-300"> (not finished)</span>}
                                            </p>
                                        ) : (
                                            <p className="text-sm text-red-300">📝 No wish list yet</p>
                                        )}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <button onClick={handleReset} className="self-center text-xs text-red-300 hover:text-red-200 border border-red-300/50 px-3 py-1.5 rounded">
                        Reset all picks for this year
                    </button>
                </>
            )}
        </section>
    );
}
