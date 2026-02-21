import type { JudgeResult, Verdict } from '../types';
import './JudgePanel.css';

interface Props {
    result: JudgeResult;
}

const VERDICT_CONFIG: Record<Verdict, { label: string; color: string; icon: string }> = {
    great_success: { label: '大成功', color: '#fbbf24', icon: '🌟' },
    success: { label: '成功', color: '#4ade80', icon: '✅' },
    partial: { label: '一部成功', color: '#60a5fa', icon: '🌀' },
    fail: { label: '失敗', color: '#f87171', icon: '❌' },
};

const JUDGE_NAMES = {
    tradition: { name: '伝統の神', icon: '🏯', focus: '地域性重視' },
    festival: { name: '祭りの神', icon: '🎆', focus: '面白さ重視' },
    guardian: { name: '守護の神', icon: '🛡️', focus: '整合性重視' },
};

export default function JudgePanel({ result }: Props) {
    const mv = result.majority_verdict;
    const mvConfig = VERDICT_CONFIG[mv];

    return (
        <div className="judge-panel">
            <div className="judge-majority" style={{ borderColor: mvConfig.color }}>
                <span className="majority-icon">{mvConfig.icon}</span>
                <div>
                    <p className="majority-label">多数決判定</p>
                    <p className="majority-verdict" style={{ color: mvConfig.color }}>
                        {mvConfig.label}
                    </p>
                </div>
            </div>

            <div className="judges-grid">
                {(Object.keys(JUDGE_NAMES) as Array<keyof typeof JUDGE_NAMES>).map((key) => {
                    const judge = result.judges[key];
                    const { label, color, icon } = VERDICT_CONFIG[judge.verdict];
                    const { name, icon: jIcon, focus } = JUDGE_NAMES[key];
                    return (
                        <div key={key} className="judge-card">
                            <div className="judge-card-header">
                                <span className="judge-icon">{jIcon}</span>
                                <div>
                                    <p className="judge-name">{name}</p>
                                    <p className="judge-focus">{focus}</p>
                                </div>
                                <span className="judge-verdict-badge" style={{ color }}>
                                    {icon} {label}
                                </span>
                            </div>

                            <div className="judge-scores">
                                <ScoreBar label="キャラ適合" value={judge.character_fit} max={2} />
                                <ScoreBar label="課題適合" value={judge.challenge_fit} max={2} />
                                <ScoreBar label="地域特性" value={judge.local_specificity} max={3} />
                                <div className="score-total-row">
                                    <span>合計</span>
                                    <span className="score-total-val">{judge.total_score} / 7</span>
                                </div>
                            </div>

                            <p className="judge-comment">{judge.comment}</p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
    const pct = (value / max) * 100;
    return (
        <div className="score-row">
            <span className="score-label">{label}</span>
            <div className="score-bar-bg">
                <div className="score-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="score-val">{value}/{max}</span>
        </div>
    );
}
