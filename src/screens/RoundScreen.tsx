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
    const { session, setRoundResult } = useSession();
    const [userAnswer, setUserAnswer] = useState('');
    const [judgeResult, setJudgeResult] = useState<JudgeResult | null>(null);
    const [judging, setJudging] = useState(false);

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
        if (!userAnswer.trim() || !event) return;
        setJudging(true);
        await new Promise((r) => setTimeout(r, 1200));
        const result = makeMockJudgeResult(userAnswer);
        setJudgeResult(result);
        setRoundResult(roundNumber, {
            roundNumber,
            eventId: event.id,
            eventText: event.text,
            userAnswer,
            judgeResult: result,
        });
        setJudging(false);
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
                </div>
            </div>

            {event && (
                <div className="event-card">
                    <h3>📜 {event.title}</h3>
                    <div className="event-image-placeholder">
                        <span className="placeholder-icon">🖼️</span>
                        <span className="placeholder-text">シチュエーション画像</span>
                    </div>
                    <p>{event.text}</p>
                </div>
            )}

            {!judgeResult && (
                <div className="answer-section">
                    <label htmlFor="user-answer">あなたの答えを語れ</label>
                    <textarea
                        id="user-answer"
                        rows={5}
                        placeholder={`${session.character.name} として、この状況にどう立ち向かうか…`}
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        disabled={judging}
                    />
                    <button
                        id="judge-btn"
                        className="btn-primary"
                        onClick={handleJudge}
                        disabled={!userAnswer.trim() || judging}
                    >
                        {judging ? '⚖️ 審判中…' : '⚖️ 判定を受ける'}
                    </button>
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
