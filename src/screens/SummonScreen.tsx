import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import './SummonScreen.css';

export default function SummonScreen() {
    const navigate = useNavigate();
    const { session } = useSession();

    // Guard: if no character, go back to title
    useEffect(() => {
        if (!session.character) {
            navigate('/', { replace: true });
            return;
        }
        const timer = setTimeout(() => navigate('/character'), 3000);
        return () => clearTimeout(timer);
    }, [navigate, session.character]);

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
