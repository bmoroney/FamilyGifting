import type { Participant } from '../types';

const ORNAMENT_COLORS = ['#e11d2e', '#14a44d', '#3b82f6', '#a855f7', '#0ea5a4', '#ec4899', '#64748b'];

/** A glass Christmas bauble with someone's face inside it. */
export function Ornament({ person, index, size }: { person: Participant; index: number; size: number }) {
    const color = ORNAMENT_COLORS[index % ORNAMENT_COLORS.length];
    return (
        <div className="relative flex flex-col items-center" style={{ width: size }}>
            {/* Gold cap and hook */}
            <div className="w-4 h-2 rounded-t-full border-2 border-christmas-gold border-b-0" />
            <div className="w-8 h-3 rounded-sm bg-gradient-to-b from-yellow-200 to-yellow-600 shadow" />
            <div
                className="relative rounded-full overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                style={{
                    width: size,
                    height: size,
                    background: `radial-gradient(circle at 35% 30%, #fff8 0%, ${color} 35%, ${color} 60%, #0008 100%)`,
                }}
            >
                <img
                    src={person.image}
                    alt=""
                    draggable={false}
                    className="absolute left-1/2 -translate-x-1/2 max-w-none pointer-events-none"
                    style={{ width: size * 0.95, top: -size * 0.12 }}
                />
                {/* Glass shine */}
                <div className="absolute inset-0 rounded-full pointer-events-none bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.55)_0%,transparent_28%)]" />
            </div>
        </div>
    );
}
