import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import QuizPanel from '../components/QuizPanel';
import './GenerateScreen.css';

export default function GenerateScreen() {
    const navigate = useNavigate();
    const { sessionId } = useSession();
    const [progress, setProgress] = useState(0);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!sessionId || done) return;

        const poll = setInterval(async () => {
            try {
                const resp = await fetch(`/api/session/${sessionId}/status`);
                const data = await resp.json();

                if (data.progress !== undefined) {
                    setProgress(data.progress);
                }
                if (data.status === 'error') {
                    setError(data.error || '生成に失敗しました');
                    clearInterval(poll);
                }

                if (data.status === 'done') {
                    setDone(true);
                    clearInterval(poll);
                }
            } catch (err) {
                console.error('Polling error:', err);
                setError('ステータス取得に失敗しました');
            }
        }, 1000);

        return () => clearInterval(poll);
    }, [sessionId, done]);

    const handleSummon = () => navigate('/summon');

    return (
        <div className="generate-screen">
            <div className="generate-header">
                <h2>キャラクターを召喚中…</h2>
                <div className="progress-bar-wrap">
                    <div className="progress-bar" style={{ width: `${progress}%` }} />
                </div>
                <p className="progress-label">{done ? '召喚完了！' : `生成中… ${progress}%`}</p>
                {error && <p className="progress-label" style={{ color: '#f87171' }}>{error}</p>}
            </div>

            <QuizPanel />

            <div className="generate-footer">
                <button
                    id="summon-btn"
                    className="btn-primary btn-summon"
                    disabled={!done || !!error}
                    onClick={handleSummon}
                >
                    {done ? '✨ 召喚する' : '待機中…'}
                </button>
                <p className="skip-note">クイズはスキップしても召喚できます</p>
            </div>
        </div>
    );
}
