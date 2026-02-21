import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import './SummonScreen.css';

export default function SummonScreen() {
    const navigate = useNavigate();
    const { session, sessionId, setCharacter, setLocalTraits } = useSession();

    // Guard: if no session, go back to title
    useEffect(() => {
        if (!sessionId) {
            navigate('/', { replace: true });
            return;
        }

        const timer = setTimeout(async () => {
            if (sessionId) {
                try {
                    const resp = await fetch(`/api/session/${sessionId}/summon`, { method: 'POST' });
                    const data = await resp.json();
                    const character = data.character || data;
                    const localTraits = data.local_traits || data.localTraits || null;
                    if (character?.name) {
                        setCharacter(character);
                        if (localTraits) setLocalTraits(localTraits);
                        navigate('/character');
                    } else {
                        // If API call was successful but no character was returned,
                        // still navigate to character screen or handle as an error.
                        // For now, proceed to character screen.
                        console.warn('Summon API returned no character data.');
                        navigate('/character');
                    }
                } catch (err) {
                    console.error('Summon error:', err);
                    // On error, still navigate to avoid being stuck on summon screen
                    navigate('/character');
                }
            } else {
                // Fallback for mock/direct access if sessionId is not available
                console.warn('No sessionId found, navigating to character screen directly.');
                navigate('/character');
            }
        }, 3000);
        return () => clearTimeout(timer);
    }, [navigate, session.character, sessionId, setCharacter, setLocalTraits]);

    return (
        <div className="summon-screen">
            <div className="summon-particles" aria-hidden="true">
                {Array.from({ length: 20 }).map((_, i) => (
                    <span key={i} className="particle" style={{ '--i': i } as React.CSSProperties} />
                ))}
            </div>
            <div className="summon-content">
                <div className="summon-circle" />
                <h2 className="summon-text">召喚</h2>
                <p className="summon-sub">地の力が集まっている…</p>
            </div>
        </div>
    );
}
