import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid'; // need to install uuid

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// In-memory session store (Mock for Phase 1)
const sessions = new Map();

/**
 * START SESSION
 * POST /api/session/start
 * Body: { placeName, localInfo }
 */
app.post('/api/session/start', (req, res) => {
    const { placeName, localInfo } = req.body;
    if (!placeName || !localInfo) {
        return res.status(400).json({ error: 'Missing placeName or localInfo' });
    }

    const sessionId = uuidv4();
    const sessionData = {
        id: sessionId,
        placeName,
        localInfo,
        status: 'generating',
        progress: 0,
        character: null,
        localTraits: null,
        createdAt: new Date(),
    };

    sessions.set(sessionId, sessionData);

    // Simulate generation progress in background
    let progress = 0;
    const interval = setInterval(() => {
        progress += 25;
        const s = sessions.get(sessionId);
        if (!s) {
            clearInterval(interval);
            return;
        }
        s.progress = progress;
        if (progress >= 100) {
            s.status = 'ready';
            clearInterval(interval);
        }
    }, 1000);

    res.json({ sessionId });
});

/**
 * GET SESSION STATUS
 * GET /api/session/status/:id
 */
app.get('/api/session/status/:id', (req, res) => {
    const session = sessions.get(req.params.id);
    if (!session) {
        return res.status(404).json({ error: 'Session not found' });
    }
    res.json({
        status: session.status,
        progress: session.progress
    });
});

/**
 * SUMMON CHARACTER
 * POST /api/session/summon/:id
 */
app.post('/api/session/summon/:id', (req, res) => {
    const session = sessions.get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    if (session.status !== 'ready') {
        return res.status(400).json({ error: 'Character not yet generated' });
    }

    // Phase 1: Return mock data (simulating DB/API result)
    const mockCharacter = {
        name: '霧舞ノ翁 (きりまいのおきな)',
        tags: ['背景', '山岳', '静寂'],
        persona: '寡黙だが深い知恵を持つ山の守り神。霧の中から現れ、迷える者を導く。',
        strengths: ['霧による視界操作', '山の動植物との対話', '記憶の読み取り'],
        taboo: ['直射日光', '騒音', '近代的な機械'],
        lore: '霧よ、晴れよ。我が名において、道を示せ。',
        imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1000&auto=format&fit=crop'
    };

    const mockLocalTraits = '深い霧と急峻な山々が特徴。古くから修験道の聖地として知られ、独自の山岳信仰が根付いている。';

    res.json({
        character: mockCharacter,
        localTraits: mockLocalTraits
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
