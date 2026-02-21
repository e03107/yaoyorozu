import { useState } from 'react';
import './QuizPanel.css';

interface QuizItem {
    q: string;
    answer: string;
}

const QUIZ: QuizItem[] = [
    { q: 'エクスペクト・〇〇〇ー〇〇', answer: 'パトローナム' },
    { q: '月に代わって〇〇〇〇〇〇', answer: 'おしおきよ' },
    { q: '我が名は〇〇〇〇〇〇', answer: 'めぐみん' },
];

export default function QuizPanel() {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [inputValue, setInputValue] = useState('');
    const [status, setStatus] = useState<'unanswered' | 'correct' | 'wrong'>('unanswered');
    const [skipped, setSkipped] = useState(false);

    const isCompleted = currentIndex >= QUIZ.length;

    const handleCheck = () => {
        if (isCompleted || skipped) return;
        const val = inputValue.trim().toLowerCase();
        const expected = QUIZ[currentIndex].answer.toLowerCase();
        const isCorrect = val === expected;

        if (isCorrect) {
            setStatus('correct');
            setTimeout(() => {
                setInputValue('');
                setStatus('unanswered');
                setCurrentIndex((prev) => prev + 1);
            }, 1000);
        } else {
            setStatus('wrong');
        }
    };

    const handleSkip = () => {
        setSkipped(true);
    };

    return (
        <div className="quiz-panel">
            <div className="quiz-header">
                <h3>🔮 召喚の呪文クイズ</h3>
                <span className="quiz-note">ゲーム結果には影響しません</span>
            </div>

            {skipped ? (
                <p className="quiz-skipped">クイズをスキップしました。召喚完了を待っています…</p>
            ) : isCompleted ? (
                <p className="quiz-completed">✅ 全問正解！召喚完了を待っています…</p>
            ) : (
                <div className={`quiz-item quiz-${status}`}>
                    <label className="quiz-q">
                        Q{currentIndex + 1}/3. 「{QUIZ[currentIndex].q}」
                    </label>
                    <div className="quiz-input-row">
                        <input
                            type="text"
                            placeholder="空白に入る言葉は…"
                            value={inputValue}
                            onChange={(e) => {
                                setInputValue(e.target.value);
                                setStatus('unanswered');
                            }}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleCheck(); }}
                            disabled={status === 'correct'}
                        />
                        <button
                            className="btn-check"
                            onClick={handleCheck}
                            disabled={!inputValue.trim() || status === 'correct'}
                        >
                            確認
                        </button>
                    </div>
                    {status === 'correct' && (
                        <p className="quiz-result correct">✅ 正解！次の問題へ…</p>
                    )}
                    {status === 'wrong' && (
                        <p className="quiz-result wrong">惜しい…もう一度</p>
                    )}

                    <div className="quiz-footer">
                        <button className="btn-skip" onClick={handleSkip}>
                            スキップ
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
