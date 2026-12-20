import type { Participant } from '../types';
import { motion } from 'framer-motion';
import { Ornament } from './Ornament';

interface OnboardingProps {
    onSelect: (user: Participant) => void;
    participants: Participant[];
}

/** Everyone hangs on the tree as an ornament; tap yours. */
export const Onboarding = ({ onSelect, participants }: OnboardingProps) => (
    <div className="w-full">
        <h2 className="title-glow text-5xl md:text-6xl text-center mb-2">Who are you?</h2>
        <p className="text-center text-christmas-cream/80 mb-3">Tap your ornament to step up to the Wheel</p>

        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {participants.map((person, i) => (
                <motion.button
                    key={person.id}
                    initial={{ y: -200, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.5, delay: i * 0.08 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9, rotate: -8 }}
                    onClick={() => onSelect(person)}
                    className="group flex flex-col items-center focus:outline-none"
                    aria-label={`I'm ${person.name}`}
                >
                    <div className="swing flex flex-col items-center" style={{ animationDelay: `${-i * 0.45}s` }}>
                        <div className="w-px h-4 bg-christmas-gold/60" />
                        <Ornament person={person} index={i} size={96} />
                        <span className="mt-2 px-3 py-0.5 rounded-full bg-christmas-pine text-christmas-cream font-bold text-lg shadow-md border-2 border-christmas-gold group-hover:bg-christmas-red transition-colors">
                            {person.name}
                        </span>
                    </div>
                </motion.button>
            ))}
        </div>
    </div>
);
