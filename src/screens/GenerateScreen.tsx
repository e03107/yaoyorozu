import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import QuizPanel from '../components/QuizPanel';
import { MOCK_CHARACTER, MOCK_LOCAL_TRAITS } from '../data/mockCharacter';
import './GenerateScreen.css';

const MOCK_DURATION_MS = 4000;

export default function GenerateScreen() {
    const navigate = useNavigate();
    const { sessionId, setCharacter, setLocalTraits } = useSession();
    const [progress, setProgress] = useState(0);
    const [done, setDone] = useState(false);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (!sessionId || done) return;

        const poll = setInterval(async () => {
            try {
                const resp = await fetch(`/api/session/status/${sessionId}`);
                const data = await resp.json();

                if (data.progress !== undefined) {
                    setProgress(data.progress);
                }

                if (data.status === 'ready') {
                    // Simulate data ready (replace with actual data from API if available)
                    setCharacter(MOCK_CHARACTER);
                    setLocalTraits(MOCK_LOCAL_TRAITS);
                    setDone(true);
                    clearInterval(poll);
                }
            } catch (err) {
                console.error('Polling error:', err);
            }
        }, 1000);

        return () => clearInterval(poll);
    }, [sessionId, done, setCharacter, setLocalTraits]); // Added setCharacter, setLocalTraits to dependencies

    const handleSummon = () => navigate('/summon');

    return (
        <div className="generate-screen">
            <div className="generate-header">
                <h2>キャラクターを召喚中…</h2>
                <div className="progress-bar-wrap">
                    <div className="progress-bar" style={{ width: `${progress}%` }} />
                </div>
                <p className="progress-label">{done ? '召喚完了！' : `生成中… ${progress}%`}</p>
            </div>

            <QuizPanel />

            <div className="generate-footer">
                <button
                    id="summon-btn"
                    className="btn-primary btn-summon"
                    disabled={!done}
                    onClick={handleSummon}
                >
                    {done ? '✨ 召喚する' : '待機中…'}
                </button>
                <p className="skip-note">クイズはスキップしても召喚できます</p>
            </div>
        </div>
    );
}
