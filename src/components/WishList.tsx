import { useState } from 'react';
import { saveIdeas } from '../lib/api';
import { SPEND_LIMIT, IDEAS_REQUIRED } from '../rules';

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
    const myDone = myIdeas.length === IDEAS_REQUIRED;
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
            ) : receiverIdeas.length ? (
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

/** Your own three ideas, for whoever drew you. Editable any time. */
function MyWishList({ personId, saved, onSaved }: MyWishListProps) {
    const done = saved.length === IDEAS_REQUIRED;
    const [editing, setEditing] = useState(!done);
    const [ideas, setIdeas] = useState<string[]>(
        Array.from({ length: IDEAS_REQUIRED }, (_, i) => saved[i] ?? '')
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const ready = ideas.every(i => i.trim());

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!ready) return;
        setSaving(true);
        setError(null);
        try {
            const res = await saveIdeas(personId, ideas);
            onSaved(res.ideas);
            setEditing(false);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setSaving(false);
        }
    };

    if (!editing) {
        return (
            <>
                <IdeaList ideas={saved} />
                <button onClick={() => setEditing(true)} className="mt-2 text-sm underline text-christmas-cream/80 hover:text-white">
                    ✏️ Change my ideas
                </button>
            </>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-2">
            <p className="text-sm text-christmas-cream/80">
                {done ? 'Your Secret Santa can see these.' : `Your next job: ${IDEAS_REQUIRED} ideas for whoever drew you (under ${SPEND_LIMIT}).`}
            </p>
            {ideas.map((idea, i) => (
                <label key={i} className="flex items-center gap-2">
                    <span className="text-xl w-7 text-center">{ICONS[i]}</span>
                    <input
                        value={idea}
                        maxLength={200}
                        onChange={e => setIdeas(prev => prev.map((v, j) => (j === i ? e.target.value : v)))}
                        placeholder={['Fuzzy socks', 'A good book', 'Fancy hot sauce'][i]}
                        className="flex-1 min-w-0 rounded-xl px-3 py-2 bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-christmas-green"
                        aria-label={`Idea ${i + 1}`}
                    />
                </label>
            ))}
            {error && <p className="text-red-300 text-sm">{error}</p>}
            <button type="submit" disabled={!ready || saving} className="btn-primary candy-border w-full py-2">
                {saving ? 'Sending to the North Pole...' : ready ? 'Save my wish list' : `Fill in all ${IDEAS_REQUIRED} ideas`}
            </button>
        </form>
    );
}

function IdeaList({ ideas }: { ideas: string[] }) {
    return (
        <ul className="space-y-1.5">
            {ideas.map((idea, i) => (
                <li key={i} className="flex gap-2 items-start bg-white/10 rounded-xl px-3 py-2">
                    <span className="text-xl">{ICONS[i]}</span>
                    <span className="pt-0.5 break-words min-w-0">{idea}</span>
                </li>
            ))}
        </ul>
    );
}
