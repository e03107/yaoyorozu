import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import JudgePanel from '../components/JudgePanel';
import eventsData from '../data/events.json';
import type { RoundResult, JudgeScore, JudgeResult, Verdict } from '../types';
import './RoundScreen.css';

interface Props {
    roundNumber: 1 | 2 | 3;
}

function makeMockJudgeScore(seed: number): JudgeScore {
    const cf = (seed % 3) as 0 | 1 | 2;
    const chf = ((seed + 1) % 3) as 0 | 1 | 2;
    const ls = ((seed + 2) % 4) as 0 | 1 | 2 | 3;
    const total = cf + chf + ls;
    let verdict: Verdict;
    if (total >= 6) verdict = 'great_success';
    else if (total >= 4) verdict = 'success';
    else if (total >= 2) verdict = 'partial';
    else verdict = 'fail';
    return {
        character_fit: cf,
        challenge_fit: chf,
        local_specificity: ls,
        total_score: total,
        verdict,
        comment: `スコア ${total}/7 — 地域性と整合性のバランスを見た評価です。`,
    };
}

function makeMockJudgeResult(userAnswer: string): JudgeResult {
    const seed = userAnswer.length;
    const tradition = makeMockJudgeScore(seed);
    const festival = makeMockJudgeScore(seed + 1);
    const guardian = makeMockJudgeScore(seed + 2);
    const successCount = [tradition, festival, guardian].filter(
        (j) => j.verdict === 'success' || j.verdict === 'great_success',
    ).length;
    const majority_verdict: Verdict = successCount >= 2 ? 'success' : 'partial';
    return { judges: { tradition, festival, guardian }, majority_verdict };
}

const ROUND_LABELS: Record<number, { title: string; difficulty: string; color: string }> = {
    1: { title: 'Round 1', difficulty: '易', color: '#4ade80' },
    2: { title: 'Round 2', difficulty: '中', color: '#facc15' },
    3: { title: 'Round 3', difficulty: '難', color: '#f87171' },
};

export default function RoundScreen({ roundNumber }: Props) {
    const navigate = useNavigate();
    const { sessionId, session, setRoundResult } = useSession();
    const [userAction, setUserAction] = useState('');
    const [loading, setLoading] = useState(false);
    const [judgeResult, setLocalJudgeResult] = useState<JudgeResult | null>(null);
    const [showCharacterInfo, setShowCharacterInfo] = useState(false);

    const events = eventsData.filter((e) => e.round_level === roundNumber);
    const event = useMemo(
        () => events[Math.floor(Math.random() * events.length)],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [roundNumber],
    );

    if (!session.character) {
        navigate('/', { replace: true });
        return null;
    }

    const label = ROUND_LABELS[roundNumber];

    const handleJudge = async () => {
        if (!userAction.trim() || !event) return;
        setLoading(true);

        try {
            const resp = await fetch(`/api/session/${sessionId}/round/${roundNumber}/judge`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    event_id: event.id,
                    event_text: event.text,
                    user_answer: userAction,
                    place_name: session.placeName,
                    local_traits: session.localTraits,
                    local_info: session.localInfo,
                    character: session.character,
                    // Backward compatibility payload
                    event,
                    userAction
                }),
            });
            const payload = await resp.json();
            const data: JudgeResult = payload.judge_result || payload;
            if (data?.judges) {
                setLocalJudgeResult(data);
                setRoundResult(roundNumber, {
                    roundNumber,
                    eventId: event.id,
                    eventTitle: event.title,
                    eventText: event.text,
                    eventImageUrl: event.imageUrl,
                    userAnswer: userAction,
                    judgeResult: data,
                });
            } else {
                throw new Error('Invalid judge result received');
            }
        } catch (err) {
            console.error('Judging error:', err);
            alert('判定に失敗しました。');
        } finally {
            setLoading(false);
        }
    };

    const handleNext = () => {
        if (roundNumber < 3) {
            navigate(`/round/${roundNumber + 1}`);
        } else {
            navigate('/result');
        }
    };

    return (
        <div className="round-screen">
            <div className="round-header">
                <span className="round-badge" style={{ borderColor: label.color, color: label.color }}>
                    {label.title} — 難易度：{label.difficulty}
                </span>
                <div className="round-character-mini">
                    <span className="char-name-mini">{session.character.name}</span>
                    <button
                        type="button"
                        className="char-info-toggle"
                        onClick={() => setShowCharacterInfo((v) => !v)}
                    >
                        {showCharacterInfo ? '閉じる' : 'キャラ情報'}
                    </button>
                </div>
            </div>

            {showCharacterInfo && (
                <section className="round-character-panel" aria-label="キャラクター情報">
                    <div className="round-character-panel-head">
                        <h3>{session.character.name}</h3>
                    </div>
                    {session.character.imageUrl && (
                        <div className="round-character-panel-image">
                            <img src={session.character.imageUrl} alt={session.character.name} />
                        </div>
                    )}
                    <p className="round-character-panel-persona">{session.character.persona}</p>
                    <div className="round-character-panel-cols">
                        <div>
                            <h4>強み</h4>
                            <ul>
                                {session.character.strengths.map((s) => (
                                    <li key={s}>{s}</li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <h4>禁忌</h4>
                            <ul>
                                {session.character.taboo.map((t) => (
                                    <li key={t}>{t}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <blockquote className="round-character-panel-lore">「{session.character.lore}」</blockquote>
                </section>
            )}

            {event && (
                <div className="event-card">
                    <h3>📜 {event.title}</h3>
                    <div className="event-image-placeholder">
                        {event.imageUrl ? (
                            <img
                                src={event.imageUrl}
                                alt={event.title}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }}
                            />
                        ) : (
                            <>
                                <span className="placeholder-icon">🖼️</span>
                                <span className="placeholder-text">シチュエーション画像</span>
                            </>
                        )}
                    </div>
                    <p>{event.text}</p>
                </div>
            )}

            {!judgeResult && (
                <div className="answer-section">
                    <label htmlFor="user-answer">あなたの答えを語れ</label>
                    <textarea
                        className="answer-input"
                        placeholder="ここにあなたの行動を入力..."
                        value={userAction}
                        onChange={(e) => setUserAction(e.target.value)}
                        disabled={loading || !!judgeResult}
                    />
                    <div className="answer-footer">
                        <button
                            className="judge-button"
                            onClick={handleJudge}
                            disabled={!userAction.trim() || loading || !!judgeResult}
                        >
                            {loading ? '審議中...' : '判定を受ける'}
                        </button>
                    </div>
                </div>
            )}

            {judgeResult && (
                <>
                    <JudgePanel result={judgeResult} />
                    <button id="next-btn" className="btn-primary btn-next" onClick={handleNext}>
                        {roundNumber < 3 ? '次のラウンドへ →' : '結果を見る →'}
                    </button>
                </>
            )}
        </div>
    );
}
