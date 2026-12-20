import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Onboarding } from './components/Onboarding';
import { Wheel } from './components/Wheel';
import { ResultCard } from './components/ResultCard';
import { Rules, WishLists } from './components/WishList';
import { Snow, StringLights, SnowDrifts } from './components/Decorations';
import type { Participant } from './types';
import family from './family.json';
import { getStatus, spin, type Status } from './lib/api';
import { AdminPanel } from './components/AdminPanel';
import { IDEAS_REQUIRED, isListDone } from './rules';
import { isMuted, setMuted, startMusic, stopMusic, audioLocked } from './lib/sound';

const participants: Participant[] = family;
const STORAGE_KEY = 'gift_exchange_user_id';
const ADMIN_ID = 'brian';
const ADMIN_KEY = 'gift_exchange_admin_password';

function App() {
  const [currentUser, setCurrentUser] = useState<Participant | null>(
    () => participants.find(p => p.id === localStorage.getItem(STORAGE_KEY)) ?? null
  );
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justSpun, setJustSpun] = useState(false); // spun this visit: celebrate the reveal
  const [spinning, setSpinning] = useState(false);
  const [muted, setMutedState] = useState(isMuted);

  const refresh = useCallback(async (user: Participant) => {
    try {
      setStatus(await getStatus(user.id));
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  const [needsTap, setNeedsTap] = useState(true);
  // Load the chosen person's status (their pick and wish lists).
  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    getStatus(currentUser.id)
      .then(s => { if (!cancelled) { setStatus(s); setError(null); } })
      .catch(err => { if (!cancelled) setError((err as Error).message); });
    return () => { cancelled = true; };
  }, [currentUser]);

  const handleLogin = (user: Participant) => {
    localStorage.setItem(STORAGE_KEY, user.id);
    setStatus(null);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCurrentUser(null);
    setStatus(null);
    setJustSpun(false);
  };

  // The server picks; the wheel then animates to the person it chose.
  const handleSpin = async (): Promise<string | null> => {
    if (!currentUser) return null;
    try {
      const { receiver_id } = await spin(currentUser.id);
      return receiver_id;
    } catch (err) {
      alert('Something went wrong with the spin: ' + (err as Error).message);
      return null;
    }
  };

  const handleSpinDone = (receiverId: string) => {
    setJustSpun(true);
    setStatus(s => (s ? { ...s, receiver_id: receiverId, picked: s.picked + 1 } : s));
    if (currentUser) void refresh(currentUser); // pick up their wish list
  };

  // Admin view (organizer only). The password is remembered for this browser tab.
  const [adminPassword, setAdminPassword] = useState<string | null>(() => sessionStorage.getItem(ADMIN_KEY));
  const [adminOpen, setAdminOpen] = useState(false);

  const openAdmin = () => {
    let password = adminPassword;
    if (!password) {
      password = prompt('Admin password:');
      if (!password) return;
      sessionStorage.setItem(ADMIN_KEY, password);
      setAdminPassword(password);
    }
    setAdminOpen(true);
  };

  const handleAdminAuthFailed = useCallback(() => {
    sessionStorage.removeItem(ADMIN_KEY);
    setAdminPassword(null);
    setAdminOpen(false);
    alert('Wrong admin password.');
  }, []);

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  const receiver = participants.find(p => p.id === status?.receiver_id);
  const ideasMissing = Boolean(receiver && status && !isListDone(status.my_ideas));

  // Holiday music from the landing page until the wheel starts spinning.
  // Browsers only allow sound after a tap, click or key press, so it also
  // (re)starts on the first one; tapping your ornament is enough.
  const musicOn = !muted && !spinning && !receiver;
  useEffect(() => {
    if (!musicOn) return;
    startMusic();
    const unlock = () => {
      startMusic();
      setNeedsTap(audioLocked());
    };
    const events = ['pointerdown', 'touchend', 'click', 'keydown'];
    events.forEach(e => window.addEventListener(e, unlock));
    return () => {
      events.forEach(e => window.removeEventListener(e, unlock));
      stopMusic();
    };
  }, [musicOn]);

  // Warn before closing the page while the wish list is still empty.
  useEffect(() => {
    if (!ideasMissing) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [ideasMissing]);
  const showResultsPage = Boolean(currentUser && status && receiver);

  let content;
  if (adminOpen && adminPassword) {
    content = (
      <AdminPanel
        password={adminPassword}
        participants={participants}
        onClose={() => setAdminOpen(false)}
        onAuthFailed={handleAdminAuthFailed}
        onReset={() => currentUser && refresh(currentUser)}
      />
    );
  } else if (error) {
    content = (
      <div className="card text-center">
        <p className="text-2xl mb-2">Couldn't reach Santa's workshop 😕</p>
        <p className="text-sm text-christmas-cream/70">{error}</p>
        {currentUser && <button className="btn-primary mt-4" onClick={() => refresh(currentUser)}>Try again</button>}
      </div>
    );
  } else if (!currentUser) {
    content = (
      <>
        {needsTap && !muted && (
          <p className="text-sm text-christmas-cream/70 animate-pulse -mb-4">🎵 Tap anywhere to start the music</p>
        )}
        <Onboarding onSelect={handleLogin} participants={participants} />
      </>
    );
  } else if (!status) {
    content = <p className="title-glow text-3xl animate-pulse">Checking Santa's list...</p>;
  } else if (showResultsPage && receiver) {
    content = (
      <div className="w-full flex flex-col items-center gap-4">
        <ResultCard key={receiver.id} receiver={receiver} celebrate={justSpun} />
        <motion.div
          initial={justSpun ? { opacity: 0, y: 40 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="w-full flex flex-col gap-4"
        >
          {ideasMissing && (
            <motion.div
              animate={{ scale: [1, 1.04, 1], rotate: [0, -1, 1, 0] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="candy-border rounded-2xl px-4 py-3 text-center text-white shadow-[0_0_30px_#e11d2e]"
            >
              <p className="font-display font-bold text-3xl leading-tight">✋ Don't leave yet!</p>
              <p className="font-bold">One more thing to do: add your {IDEAS_REQUIRED} gift ideas below 👇</p>
            </motion.div>
          )}
          <WishLists
            personId={currentUser.id}
            myIdeas={status.my_ideas}
            onSaved={ideas => setStatus(s => (s ? { ...s, my_ideas: ideas } : s))}
            receiverName={receiver.name}
            receiverIdeas={status.receiver_ideas}
          />
          <Rules />
        </motion.div>
      </div>
    );
  } else {
    content = (
      <div className="flex flex-col items-center gap-2">
        <h2 className="title-glow text-3xl md:text-5xl text-center">{currentUser.name}, spin the Wheel of Destiny!</h2>
        <div className="h-8" />

        <Wheel
          allSegments={participants.filter(p => p.id !== currentUser.id)} // everyone except me
          onSpin={handleSpin}
          onDone={handleSpinDone}
          onSpinningChange={setSpinning}
        />
        <p className="text-christmas-cream/80 mt-4">
          🎄 {status.picked} of {status.total} elves have spun so far
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden flex flex-col items-center px-4 pt-12 pb-16">
      <Snow />
      <StringLights fast={spinning} />
      <SnowDrifts />

      {/* Top bar: small title on the left, sound toggle on the right */}
      <header className="relative z-10 w-full max-w-5xl flex items-center justify-between py-2">
        <motion.h1
          initial={{ x: -40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ type: 'spring', bounce: 0.5 }}
          className="title-glow text-3xl md:text-4xl"
        >
          🎅 Secret Santa
        </motion.h1>
        <button
          onClick={toggleMute}
          className="w-11 h-11 rounded-full bg-white/10 backdrop-blur text-xl hover:bg-white/20"
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
        >
          {muted ? '🔕' : '🔔'}
        </button>
      </header>

      <main className="relative z-10 w-full max-w-xl flex-1 flex flex-col items-center justify-start gap-6 pt-2">
        {content}
      </main>

      <footer className="relative z-10 pt-6 text-christmas-cream/60 text-sm flex flex-col items-center gap-2">
        <p>Made with ❤️ (and too much eggnog) for the family</p>
        {currentUser && (
          <div className="flex items-center gap-4">
            <button onClick={handleLogout} className="text-xs underline hover:text-white">
              Not {currentUser.name}? Switch person
            </button>
            {currentUser.id === ADMIN_ID && (
              <button
                onClick={openAdmin}
                className="text-xs text-christmas-gold hover:text-white border border-christmas-gold/50 px-2 py-1 rounded"
              >
                👑 Admin
              </button>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}

export default App;
