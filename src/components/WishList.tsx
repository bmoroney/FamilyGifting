import { useEffect, useRef, useState } from 'react';
import { saveIdeas } from '../lib/api';
import { SPEND_LIMIT, IDEAS_REQUIRED, isListDone } from '../rules';

const ICONS = ['🎄', '⭐', '🔔'];

/** The house rules as one compact row of badges. */
export function Rules() {
    const rules = [
        ['💰', `${SPEND_LIMIT} limit`],
        ['📝', `${IDEAS_REQUIRED} ideas each`],
        ['🤫', 'Keep it secret'],
    ];
    return (
        <section aria-label="The rules" className="w-full flex flex-wrap justify-center gap-2">
            {rules.map(([icon, text]) => (
                <span key={text} className="px-3 py-1.5 rounded-full bg-white/10 border border-christmas-gold/40 font-bold text-sm md:text-base">
                    {icon} {text}
                </span>
            ))}
        </section>
    );
}

interface WishListsProps {
    personId: string;
    myIdeas: string[];
    onSaved: (ideas: string[]) => void;
    receiverName: string;
    receiverIdeas: string[];
}

/** Your wish list and the one for the person you drew, as two tabs in one card. */
export function WishLists({ personId, myIdeas, onSaved, receiverName, receiverIdeas }: WishListsProps) {
    const myDone = isListDone(myIdeas);
    const [tab, setTab] = useState<'mine' | 'theirs'>(myDone ? 'theirs' : 'mine');

    const tabClass = (active: boolean) =>
        `flex-1 py-2 rounded-full font-bold transition-colors ${active ? 'bg-christmas-red text-white shadow' : 'text-christmas-cream/80 hover:bg-white/10'}`;

    return (
        <section className={`card w-full text-left p-4 ${myDone ? '' : 'ring-4 ring-christmas-red/70'}`}>
            <div className="flex gap-1 mb-3 bg-black/20 rounded-full p-1" role="tablist">
                <button role="tab" aria-selected={tab === 'mine'} className={tabClass(tab === 'mine')} onClick={() => setTab('mine')}>
                    🎁 My list{myDone ? '' : ' ❗'}
                </button>
                <button role="tab" aria-selected={tab === 'theirs'} className={tabClass(tab === 'theirs')} onClick={() => setTab('theirs')}>
                    🎅 {receiverName}'s list
                </button>
            </div>

            {tab === 'mine' ? (
                <MyWishList personId={personId} saved={myIdeas} onSaved={onSaved} />
            ) : receiverIdeas.some(i => i.trim()) ? (
                <IdeaList ideas={receiverIdeas} />
            ) : (
                <p className="text-christmas-cream/80 py-2">{receiverName} hasn't added ideas yet. The elves will nag them. Check back soon!</p>
            )}
        </section>
    );
}

interface MyWishListProps {
    personId: string;
    saved: string[];
    onSaved: (ideas: string[]) => void;
}

const SAVE_DELAY_MS = 800;
const normalize = (ideas: string[]) => JSON.stringify(ideas.map(i => i.trim()));

/** Your own three ideas, for whoever drew you. Saves automatically as you type. */
function MyWishList({ personId, saved, onSaved }: MyWishListProps) {
    const [ideas, setIdeas] = useState<string[]>(
        Array.from({ length: IDEAS_REQUIRED }, (_, i) => saved[i] ?? '')
    );
    const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);

    const lastSaved = useRef(normalize(ideas)); // what the server has
    const latest = useRef(ideas); // what's in the boxes right now
    const queue = useRef<Promise<void>>(Promise.resolve()); // saves run one at a time, in order

    // Save whatever is in the boxes now, if it differs from what was last saved.
    const saveNow = () => {
        queue.current = queue.current.then(async () => {
            const current = latest.current;
            if (normalize(current) === lastSaved.current) return;
            setState('saving');
            try {
                const res = await saveIdeas(personId, current);
                lastSaved.current = normalize(current);
                onSaved(res.ideas);
                setError(null);
                setState('saved');
            } catch (err) {
                setError((err as Error).message);
                setState('error');
            }
        });
    };

    // Save a moment after typing stops.
    useEffect(() => {
        latest.current = ideas;
        if (normalize(ideas) === lastSaved.current) return;
        const timer = setTimeout(saveNow, SAVE_DELAY_MS);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- saveNow reads refs, so it never goes stale
    }, [ideas]);

    // Don't drop the last few keystrokes when the page closes or the person switches.
    useEffect(() => {
        const flush = () => {
            if (normalize(latest.current) !== lastSaved.current) {
                void fetch(`/api/ideas/${encodeURIComponent(personId)}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ideas: latest.current }),
                    keepalive: true,
                });
            }
        };
        window.addEventListener('pagehide', flush);
        return () => {
            window.removeEventListener('pagehide', flush);
            flush();
        };
    }, [personId]);

    const filled = ideas.filter(i => i.trim()).length;

    return (
        <div className="space-y-2">
            <p className="text-sm text-christmas-cream/80">
                {filled === IDEAS_REQUIRED
                    ? 'Your Secret Santa can see these. Change them any time.'
                    : `Your next job: ${IDEAS_REQUIRED} ideas for whoever drew you (under ${SPEND_LIMIT}).`}
            </p>
            {ideas.map((idea, i) => (
                <label key={i} className="flex items-center gap-2">
                    <span className="text-xl w-7 text-center">{ICONS[i]}</span>
                    <input
                        value={idea}
                        maxLength={200}
                        onChange={e => setIdeas(prev => prev.map((v, j) => (j === i ? e.target.value : v)))}
                        onBlur={saveNow}
                        placeholder={['Fuzzy socks', 'A good book', 'Fancy hot sauce'][i]}
                        className="flex-1 min-w-0 rounded-xl px-3 py-2 bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-christmas-green"
                        aria-label={`Idea ${i + 1}`}
                    />
                </label>
            ))}
            <p className="text-sm h-5 text-right" aria-live="polite">
                {state === 'saving' && <span className="text-christmas-cream/70">Saving...</span>}
                {state === 'saved' && <span className="text-green-300">✓ Saved{filled < IDEAS_REQUIRED ? ` (${filled} of ${IDEAS_REQUIRED})` : ''}</span>}
                {state === 'error' && <span className="text-red-300">Couldn't save: {error}. Keep typing to retry.</span>}
            </p>
        </div>
    );
}

function IdeaList({ ideas }: { ideas: string[] }) {
    return (
        <ul className="space-y-1.5">
            {ideas.map((idea, i) => idea.trim() && (
                <li key={i} className="flex gap-2 items-start bg-white/10 rounded-xl px-3 py-2">
                    <span className="text-xl">{ICONS[i]}</span>
                    <span className="pt-0.5 break-words min-w-0">{idea}</span>
                </li>
            ))}
        </ul>
    );
}
