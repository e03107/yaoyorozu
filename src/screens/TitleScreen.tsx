import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import './TitleScreen.css';

export default function TitleScreen() {
    const navigate = useNavigate();
    const { session, setPlaceName, setLocalInfo, setSessionId, resetSession } = useSession();
    const [loading, setLoading] = useState(false);

    const isReady = session.placeName.trim().length > 0 && session.localInfo.trim().length > 0;

    const handleStart = async () => {
        setLoading(true);
        resetSession(); // Reset session before starting a new one

        if (!session.placeName || !session.localInfo) {
            setLoading(false); // Ensure loading is reset if validation fails
            return;
        }

        try {
            const resp = await fetch('/api/session/start', { // Changed to relative path
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ place_name: session.placeName, local_info: session.localInfo }),
            });

            const data = await resp.json();
            const sessionId = data.session_id || data.sessionId;
            if (sessionId) {
                setSessionId(sessionId);
                navigate('/generate');
            } else {
                alert('セッションの開始に失敗しました。');
                setLoading(false); // Reset loading on error
            }
        } catch (err) {
            console.error(err);
            alert('サーバーに接続できません。');
            setLoading(false); // Reset loading on error
        }
    };

    return (
        <div className="title-screen">
            <div className="title-bg" aria-hidden="true" />
            <div className="title-content">
                <h1 className="title-logo">YAOYOROZU</h1>
                <p className="title-sub">八百万の地より　召喚せよ</p>

                <div className="title-form">
                    <div className="field">
                        <label htmlFor="place-name">地名 <span className="required">*</span></label>
                        <input
                            id="place-name"
                            type="text"
                            placeholder="例：京都府宇治市"
                            value={session.placeName}
                            onChange={(e) => setPlaceName(e.target.value)}
                            disabled={loading}
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="local-info">その場所ならでは情報 <span className="required">*</span></label>
                        <textarea
                            id="local-info"
                            placeholder="例：宇治茶の産地として有名で、平等院鳳凰堂がある。源氏物語の宇治十帖の舞台でもある。"
                            value={session.localInfo}
                            onChange={(e) => setLocalInfo(e.target.value)}
                            rows={4}
                            disabled={loading}
                        />
                    </div>

                    <button
                        id="start-btn"
                        className="btn-primary"
                        onClick={handleStart}
                        disabled={!isReady || loading}
                    >
                        {loading ? '召喚準備中…' : '召喚開始'}
                    </button>
                </div>
            </div>
        </div>
    );
}
