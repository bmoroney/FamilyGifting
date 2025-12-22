import { useState, useEffect } from 'react';
import { Onboarding } from './components/Onboarding';
import { Wheel } from './components/Wheel';
import { ResultCard } from './components/ResultCard';
import type { Participant, Assignment } from './types';
import { supabase } from './lib/supabase';
import { getValidCandidates } from './lib/logic';

function App() {
  const [currentUser, setCurrentUser] = useState<Participant | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [seeding, setSeeding] = useState(false);

  // Load data
  useEffect(() => {
    const fetchData = async () => {
      // 1. Get Participants
      const { data: userData, error: userError } = await supabase
        .from('participants')
        .select('*');

      if (userError) {
        console.error('Error loading participants:', userError);
      } else if (userData) {
        setParticipants(userData);
      }

      // 2. Get All Assignments (to know who is taken)
      const { data: assignmentData, error: assignmentError } = await supabase
        .from('assignments')
        .select('*');

      if (assignmentError) console.error(assignmentError);
      else if (assignmentData) setAssignments(assignmentData);

      // 3. Check Session
      const storedUserId = localStorage.getItem('gift_exchange_user_id');
      if (storedUserId && userData) {
        const foundUser = userData.find(u => u.id === storedUserId);
        if (foundUser) {
          setCurrentUser(foundUser);
          // Did I already give?
          if (assignmentData) {
            const myAssignment = assignmentData.find(a => a.giver_id === foundUser.id);
            if (myAssignment) setAssignment(myAssignment);
          }
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [assignment]); // Reload if assignment changes

  const handleLogin = (user: Participant) => {
    setCurrentUser(user);
    localStorage.setItem('gift_exchange_user_id', user.id);

    // Check if I already have an assignment
    const myAssignment = assignments.find(a => a.giver_id === user.id);
    if (myAssignment) setAssignment(myAssignment);
  };

  const handleAssignmentComplete = async (newAssignment: Assignment) => {
    // Save to DB
    const { error } = await supabase
      .from('assignments')
      .insert([newAssignment]);

    if (error) {
      alert('Error saving assignment! Please spin again.');
      console.error(error);
      return;
    }

    setAssignment(newAssignment);
    setAssignments(prev => [...prev, newAssignment]);
  };

  // Temporary Helper to Seed DB
  const seedDB = async () => {
    setSeeding(true);
    const { error } = await supabase.from('participants').insert([
      { name: 'Mom', image: '/images/mom.jpg' },
      { name: 'Dad', image: '/images/dad.jpg' },
      { name: 'Jack', image: '/images/jack.jpg' },
      { name: 'Brendan', image: '/images/brendan.jpg' },
      { name: 'Grace', image: '/images/grace.jpg' },
    ]);
    if (error) alert('Error seeding: ' + error.message);
    else {
      alert('Database Seeded! Reloading page...');
      window.location.reload();
    }
    setSeeding(false);
  };

  if (loading) return <div className="min-h-screen bg-christmas-cream flex items-center justify-center text-christmas-red font-serif text-2xl animate-pulse">Loading Santa's List...</div>;

  // Filter candidates properly
  const candidates = currentUser
    ? getValidCandidates(currentUser.id, participants, assignments)
    : [];

  return (
    <div className="min-h-screen bg-christmas-cream p-4 flex flex-col items-center">
      <header className="w-full text-center py-6">
        <h1 className="text-5xl md:text-6xl drop-shadow-sm font-mountains text-christmas-red">Secret Santa 🎅</h1>
      </header>

      <main className="w-full max-w-lg flex-1 flex flex-col items-center justify-center gap-8">
        {participants.length === 0 ? (
          <div className="text-center">
            <p className="mb-4 text-xl">Database looks empty!</p>
            <button onClick={seedDB} disabled={seeding} className="btn-primary">
              {seeding ? 'Seeding...' : 'Seed Database with Family'}
            </button>
          </div>
        ) : !currentUser ? (
          <Onboarding onSelect={handleLogin} participants={participants} />
        ) : assignment ? (
          <ResultCard assignment={assignment} allParticipants={participants} />
        ) : (
          <Wheel
            currentUser={currentUser}
            allSegments={participants.filter(p => p.id !== currentUser.id)} // Show everyone except me
            validCandidates={candidates} // But only pick from valid ones
            onAssign={handleAssignmentComplete}
          />
        )}
      </main>

      <footer className="py-4 text-christmas-green/60 text-sm flex flex-col items-center gap-2">
        <p>Made with ❤️ for the Family</p>
        {currentUser && (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => {
                localStorage.removeItem('gift_exchange_user_id');
                window.location.reload();
              }}
              className="text-xs underline hover:text-christmas-red"
            >
              Log Out
            </button>

            {currentUser.name === 'Dad' && (
              <button
                onClick={async () => {
                  if (confirm('DANGER: This will delete ALL assignments for EVERYONE. Are you sure you want to reset the game?')) {
                    const { error } = await supabase.from('assignments').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
                    if (error) alert('Error resetting: ' + error.message);
                    else {
                      localStorage.removeItem('gift_exchange_user_id');
                      window.location.reload();
                    }
                  }
                }}
                className="text-xs text-red-400 hover:text-red-600 border border-red-200 px-2 py-1 rounded"
              >
                Reset Entire Game (Admin)
              </button>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}

export default App;
