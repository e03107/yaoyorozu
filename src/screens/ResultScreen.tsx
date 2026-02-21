import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import type { Verdict } from '../types';
import './ResultScreen.css';

const VERDICT_LABELS: Record<Verdict, { label: string; color: string; icon: string }> = {
    great_success: { label: '大成功！', color: '#fbbf24', icon: '🌟' },
    success: { label: '成功', color: '#4ade80', icon: '✅' },
    partial: { label: '一部成功', color: '#60a5fa', icon: '🌀' },
    fail: { label: '失敗', color: '#f87171', icon: '❌' },
};

export default function ResultScreen() {
    const navigate = useNavigate();
    const { session, resetSession } = useSession();

    const results = session.roundResults;
    const successCount = results.filter(
        (r) =>
            r?.judgeResult.majority_verdict === 'success' ||
            r?.judgeResult.majority_verdict === 'great_success',
    ).length;
    const totalRounds = results.filter(Boolean).length;

    const handleReplay = () => {
        resetSession();
        navigate('/');
    };

    return (
        <div className="result-screen">
            <div className="result-header">
                <h2>探索終了</h2>
                {session.character?.imageUrl && (
                    <div className="result-character-image">
                        <img src={session.character.imageUrl} alt={session.character.name} />
                    </div>
                )}
                {session.character && (
                    <p className="result-char-name">― {session.character.name} の旅 ―</p>
                )}
            </div>

            <div className="result-round-gallery">
                {results.map((r, i) => {
                    if (!r) return null;
                    const v = r.judgeResult.majority_verdict;
                    const { label, color, icon } = VERDICT_LABELS[v];
                    return (
                        <div key={`img-${i}`} className="result-round-card">
                            <div className="result-round-thumb">
                                {r.eventImageUrl ? (
                                    <img src={r.eventImageUrl} alt={`Round ${i + 1}`} />
                                ) : (
                                    <div className="result-round-thumb-empty">No Image</div>
                                )}
                                <span className="result-round-badge" style={{ background: color }}>
                                    {icon} {label}
                                </span>
                            </div>
                            <p className="result-round-caption">Round {i + 1}</p>
                        </div>
                    );
                })}
            </div>

            <div className="result-summary">
                <div className="result-score">
                    <span className="score-num">{successCount}</span>
                    <span className="score-sep"> / </span>
                    <span className="score-total">{totalRounds}</span>
                    <p className="score-label">ラウンド成功</p>
                </div>
            </div>

            <div className="round-breakdown">
                {results.map((r, i) => {
                    if (!r) return null;
                    const v = r.judgeResult.majority_verdict;
                    const { label, color, icon } = VERDICT_LABELS[v];
                    return (
                        <div key={i} className="round-result-row">
                            <span className="round-result-num">Round {i + 1}</span>
                            <span className="round-result-event">{r.eventTitle || r.eventId.replace(/_/g, '–')}</span>
                            <span className="round-result-verdict" style={{ color }}>
                                {icon} {label}
                            </span>
                        </div>
                    );
                })}
            </div>

            {session.character && (
                <blockquote className="result-lore">
                    「{session.character.lore}」
                    <footer>— {session.character.name}</footer>
                </blockquote>
            )}

            <button id="replay-btn" className="btn-primary btn-replay" onClick={handleReplay}>
                🔁 もう一度召喚する
            </button>
        </div>
    );
}
