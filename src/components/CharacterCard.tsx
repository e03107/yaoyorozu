import type { CharacterCard as CharacterCardType } from '../types';
import './CharacterCard.css';

interface Props {
    character: CharacterCardType;
}

export default function CharacterCard({ character }: Props) {
    return (
        <div className="character-card">
            <div className="card-glow" aria-hidden="true" />

            <div className="card-header">
                <h2 className="card-name">{character.name}</h2>
                <div className="card-tags">
                    {character.tags.map((tag) => (
                        <span key={tag} className="tag">#{tag}</span>
                    ))}
                </div>
            </div>

            <div className="card-image-container">
                {character.imageUrl ? (
                    <img src={character.imageUrl} alt={character.name} className="character-portrait" />
                ) : (
                    <div className="image-placeholder">
                        <span>No Image</span>
                    </div>
                )}
            </div>

            <div className="card-body">
                <section className="card-section">
                    <h4>✨ 人格・振る舞い</h4>
                    <p>{character.persona}</p>
                </section>

                <section className="card-section">
                    <h4>⚔️ 強み</h4>
                    <ul>
                        {character.strengths.map((s) => (
                            <li key={s}>{s}</li>
                        ))}
                    </ul>
                </section>

                <section className="card-section taboo-section">
                    <h4>🚫 禁忌</h4>
                    <ul className="taboo-list">
                        {character.taboo.map((t) => (
                            <li key={t}>{t}</li>
                        ))}
                    </ul>
                </section>
            </div>

            <div className="card-footer">
                <blockquote className="card-lore">「{character.lore}」</blockquote>
            </div>
        </div>
    );
}
