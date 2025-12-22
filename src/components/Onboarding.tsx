import type { Participant } from '../types';
import { motion } from 'framer-motion';

interface OnboardingProps {
    onSelect: (user: Participant) => void;
    participants: Participant[];
}

export const Onboarding = ({ onSelect, participants }: OnboardingProps) => {
    return (
        <div className="w-full">
            <h2 className="text-3xl text-center mb-8 font-serif text-christmas-green drop-shadow-sm font-bold">Who are you?</h2>
            <div className="grid grid-cols-2 gap-4">
                {participants.map((person) => (
                    <motion.button
                        key={person.id}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onSelect(person)}
                        className="btn-primary py-4 px-2 bg-white text-christmas-red border-2 border-christmas-red hover:bg-christmas-red hover:text-white transition-colors shadow-md flex flex-col items-center gap-2 h-auto rounded-xl"
                    >
                        <div className="relative">
                            <img
                                src={person.image}
                                alt={person.name}
                                className="w-24 h-24 rounded-full object-cover border-4 border-christmas-gold shadow-sm bg-gray-200"
                            />
                        </div>
                        <span className="text-xl font-bold">{person.name}</span>
                    </motion.button>
                ))}
            </div>
        </div>
    );
};
