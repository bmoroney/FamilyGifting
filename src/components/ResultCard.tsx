import type { Participant } from '../types';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { jingle } from '../lib/sound';

interface ResultCardProps {
    receiver: Participant;
    celebrate: boolean; // true right after spinning: confetti, jingle and a big entrance
}

function confettiBurst() {
    const colors = ['#e11d2e', '#14a44d', '#ffc83d', '#ffffff'];
    const shapes = ['❄️', '🎄', '⭐'].map(text => confetti.shapeFromText({ text, scalar: 2 }));
    const base = { colors, disableForReducedMotion: true, zIndex: 50 };
    confetti({ ...base, particleCount: 120, spread: 100, startVelocity: 55, origin: { y: 0.3 } });
    confetti({ ...base, particleCount: 40, spread: 120, scalar: 2, shapes, origin: { y: 0.3 } });
    setTimeout(() => {
        confetti({ ...base, particleCount: 60, angle: 60, spread: 70, origin: { x: 0, y: 0.6 } });
        confetti({ ...base, particleCount: 60, angle: 120, spread: 70, origin: { x: 1, y: 0.6 } });
    }, 350);
}

/** Who you're buying for. */
export const ResultCard = ({ receiver, celebrate }: ResultCardProps) => {
    useEffect(() => {
        if (!celebrate) return;
        confettiBurst();
        jingle();
    }, [celebrate]);

    return (
        <motion.div
            initial={celebrate ? { opacity: 0, scale: 0.8 } : false}
            animate={{ opacity: 1, scale: 1 }}
            className="card w-full flex items-center gap-4 py-4 text-left"
        >
            <motion.img
                src={receiver.image}
                alt={receiver.name}
                initial={celebrate ? { y: 120, scale: 0.2, rotate: -30 } : false}
                animate={{ y: 0, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', bounce: 0.6, delay: 0.2 }}
                className="w-24 md:w-28 shrink-0 drop-shadow-[0_8px_20px_rgba(0,0,0,0.6)]"
            />
            <div className="min-w-0">
                <p className="font-bold text-christmas-cream/90">Ho ho ho! You're Secret Santa for...</p>
                <motion.p
                    initial={celebrate ? { scale: 3, opacity: 0 } : false}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.5, delay: 0.5 }}
                    className="title-glow text-5xl md:text-6xl leading-tight origin-left"
                >
                    {receiver.name}!
                </motion.p>
                <p className="text-sm text-christmas-cream/70">🤫 Shh! It's a secret!</p>
            </div>
        </motion.div>
    );
};
