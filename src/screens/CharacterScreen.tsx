import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import CharacterCard from '../components/CharacterCard';
import './CharacterScreen.css';

export default function CharacterScreen() {
    const navigate = useNavigate();
    const { session } = useSession();

    if (!session.character) {
        navigate('/', { replace: true });
        return null;
    }

    return (
        <div className="character-screen">
            <div className="character-header">
                <h2>召喚された存在</h2>
                <p className="character-place">
                    ✦ {session.placeName || '不明の地'} より ✦
                </p>
            </div>

            <CharacterCard character={session.character} />

            {session.localTraits && (
                <div className="local-traits-box">
                    <h3>この地の特性</h3>
                    <p>{session.localTraits}</p>
                </div>
            )}

            <button
                id="adventure-btn"
                className="btn-primary btn-adventure"
                onClick={() => navigate('/round/1')}
            >
                ⚔️ 冒険へ！
            </button>
        </div>
    );
}
