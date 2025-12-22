import type { Assignment, Participant } from '../types';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

interface ResultCardProps {
    assignment: Assignment;
    allParticipants: Participant[];
}

export const ResultCard = ({ assignment, allParticipants }: ResultCardProps) => {
    const receiver = allParticipants.find(p => p.id === assignment.receiver_id);
    const [revealed, setRevealed] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setRevealed(true), 500);
        return () => clearTimeout(timer);
    }, []);

    if (!receiver) return <div>Error: Person not found</div>;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card w-full text-center bg-white/90 backdrop-blur-sm border-4 border-christmas-gold"
        >
            <h3 className="text-3xl text-christmas-green mb-4 font-serif font-bold">You got...</h3>

            {revealed && (
                <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", bounce: 0.5 }}
                    className="flex flex-col items-center"
                >
                    <motion.div
                        animate={{
                            rotate: [0, -5, 5, -5, 0],
                            transition: { duration: 2, repeat: Infinity }
                        }}
                    >
                        <img
                            src={receiver.image}
                            alt={receiver.name}
                            className="w-48 h-48 rounded-full object-cover border-4 border-christmas-gold shadow-lg mb-6 bg-gray-200"
                        />
                    </motion.div>

                    <p className="text-5xl font-serif text-christmas-red font-bold mb-6">
                        {receiver.name}
                    </p>
                    <p className="text-gray-500 italic">
                        Shh! Keep it a secret! 🤫
                    </p>
                </motion.div>
            )}
        </motion.div>
    );
};
