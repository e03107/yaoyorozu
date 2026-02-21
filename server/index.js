import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { getPlaceDetails } from './services/placesService.js';
import { generateCharacter, generateCharacterImage, judgeAction } from './services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '127.0.0.1';
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
const API_SHARED_KEY = process.env.INTERNAL_API_KEY || '';
const JSON_LIMIT = process.env.JSON_LIMIT || '32kb';
const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 60);
const GENERATED_DIR = path.join(__dirname, 'generated');
const PUBLIC_SERVER_ORIGIN = process.env.PUBLIC_SERVER_ORIGIN || `http://${HOST}:${PORT}`;

app.disable('x-powered-by');

app.use(cors({
    origin(origin, callback) {
        // Allow non-browser clients (no Origin) and whitelisted browser origins.
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('CORS blocked'));
    }
}));
app.use(express.json({ limit: JSON_LIMIT }));
app.use('/generated', express.static(GENERATED_DIR));

// Simple in-memory rate limit.
const rateBuckets = new Map();
app.use((req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };

    if (now > bucket.resetAt) {
        bucket.count = 0;
        bucket.resetAt = now + RATE_LIMIT_WINDOW_MS;
    }

    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (bucket.count > RATE_LIMIT_MAX) {
        return res.status(429).json({ error: 'Too many requests' });
    }
    return next();
});

// Optional shared-key auth for hackathon deployments.
app.use('/api', (req, res, next) => {
    if (!API_SHARED_KEY) return next();
    const apiKey = req.header('x-api-key');
    const auth = req.header('authorization');
    const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : '';
    if (apiKey === API_SHARED_KEY || bearer === API_SHARED_KEY) {
        return next();
    }
    return res.status(401).json({ error: 'Unauthorized' });
});

// In-memory session store
const sessions = new Map();

function toClientStatus(status) {
    if (status === 'ready') return 'done';
    if (status === 'generating') return 'running';
    return status;
}

/**
 * Background Generation Flow
 */
async function runGeneration(sessionId) {
    const session = sessions.get(sessionId);
    if (!session) return;

    try {
        console.log(`[${sessionId}] Starting generation for: ${session.placeName}`);

        // Stage 1: Google Places
        session.progress = 10;
        const placeData = await getPlaceDetails(session.placeName);
        console.log(`[${sessionId}] Places data fetched:`, placeData ? 'Success' : 'Fallback');
        session.progress = 30;

        // Stage 2: Gemini Character Generation
        const result = await generateCharacter(
            placeData || { displayName: session.placeName, address: '', summary: '', types: [] },
            session.localInfo
        );

        if (!result) throw new Error('AI generation failed');

        console.log(`[${sessionId}] Character generated: ${result.character.name}`);
        session.character = result.character;
        session.localTraits = result.localTraits;
        session.progress = 70;

        // Stage 3: Image Generation
        const imageUrl = await generateCharacterImage(result.character);
        session.character.imageUrl = imageUrl.startsWith('/')
            ? `${PUBLIC_SERVER_ORIGIN}${imageUrl}`
            : imageUrl;
        console.log(`[${sessionId}] Image URL set: ${imageUrl}`);

        session.progress = 100;
        session.status = 'ready';
        console.log(`[${sessionId}] Generation ready!`);
    } catch (error) {
        console.error(`[${sessionId}] Generation error:`, error.message);
        session.status = 'error';
        session.error = 'Generation failed. Please retry.';
    }
}

/**
 * START SESSION
 */
app.post('/api/session/start', (req, res) => {
    const placeName = req.body.place_name ?? req.body.placeName;
    const localInfo = req.body.local_info ?? req.body.localInfo;
    if (!placeName || !localInfo) {
        return res.status(400).json({ error: 'Missing place_name or local_info' });
    }
    if (typeof placeName !== 'string' || typeof localInfo !== 'string') {
        return res.status(400).json({ error: 'Invalid input types' });
    }
    if (placeName.length > 120 || localInfo.length > 1000) {
        return res.status(400).json({ error: 'Input too long' });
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

    // Start background process
    runGeneration(sessionId);

    res.json({
        session_id: sessionId,
        status: 'running',
        // Backward compatibility for existing frontend
        sessionId
    });
});

/**
 * GET SESSION STATUS
 */
function handleGetStatus(req, res) {
    const session = sessions.get(req.params.id);
    if (!session) {
        return res.status(404).json({ error: 'Session not found' });
    }
    const isDone = session.status === 'ready';
    return res.json({
        status: toClientStatus(session.status),
        progress: session.progress,
        character: isDone ? session.character : null,
        local_traits: isDone ? session.localTraits : null,
        error: session.error,
        // Backward compatibility
        localTraits: isDone ? session.localTraits : null
    });
}
app.get('/api/session/:id/status', handleGetStatus);
app.get('/api/session/status/:id', handleGetStatus);

/**
 * SUMMON CHARACTER
 */
function handleSummon(req, res) {
    const session = sessions.get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    if (session.status !== 'ready') {
        return res.status(400).json({ error: 'Character not yet generated', status: session.status });
    }

    return res.json({
        ...session.character,
        local_traits: session.localTraits,
        // Backward compatibility
        character: session.character,
        localTraits: session.localTraits
    });
}
app.post('/api/session/:id/summon', handleSummon);
app.post('/api/session/summon/:id', handleSummon);

/**
 * JUDGE ACTION
 */
async function handleJudge(req, res) {
    const session = sessions.get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const event = req.body.event ?? {
        id: req.body.event_id,
        text: req.body.event_text
    };
    const userAction = req.body.userAction ?? req.body.user_answer;
    if (!event || !userAction) {
        return res.status(400).json({ error: 'Missing event/user_action payload' });
    }
    if (typeof userAction !== 'string' || typeof event !== 'object') {
        return res.status(400).json({ error: 'Invalid input types' });
    }
    if (userAction.length > 1200) {
        return res.status(400).json({ error: 'Input too long' });
    }

    const result = await judgeAction(session.character, event, userAction);
    if (!result) return res.status(500).json({ error: 'Judging failed' });

    return res.json({
        judge_result: result,
        // Backward compatibility
        ...result
    });
}
app.post('/api/session/:id/round/:n/judge', handleJudge);
app.post('/api/session/judge/:id', handleJudge);

app.listen(PORT, HOST, () => {
    console.log(`Server is running on http://${HOST}:${PORT}`);
});
