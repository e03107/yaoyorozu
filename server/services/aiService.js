import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const REFERER = process.env.API_REFERER || 'http://localhost:5173/';
const GENERATED_DIR = path.join(__dirname, '../generated');
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-flash-latest';
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';

async function persistImageBytes(imageBytes, ext = 'png') {
    await fs.mkdir(GENERATED_DIR, { recursive: true });
    const fileName = `${randomUUID()}.${ext}`;
    const filePath = path.join(GENERATED_DIR, fileName);
    await fs.writeFile(filePath, imageBytes);
    return `/generated/${fileName}`;
}

async function persistImageFromUrl(imageUrl) {
    const resp = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 15000 });
    return persistImageBytes(Buffer.from(resp.data), 'jpg');
}

function buildFallbackSeed(characterData) {
    const src = [
        characterData?.name || '',
        ...(characterData?.tags || []),
        characterData?.persona || '',
        randomUUID(),
    ].join('|');
    return encodeURIComponent(src.slice(0, 120) || randomUUID());
}

function buildFallbackCharacter(placeDetails) {
    const name = `${placeDetails.displayName || '名もなき地'}の導き手`;
    const localTraits = `${placeDetails.displayName || 'この土地'}は、${placeDetails.address || '不明'}に位置する場所です。${placeDetails.summary || '古くからの由緒ある地として知られています。'}`;
    const character = {
        name: `${name} (みちびきて)`,
        tags: placeDetails.types?.slice(0, 3) || ['精霊', '土地', '守護'],
        persona: `${placeDetails.displayName || 'この地'}の意志が具現化した存在。訪れる者にその土地の記憶を語り継ぐ。`,
        strengths: ['土地の記憶の再現', '地脈の操作', '天候の予読'],
        taboo: ['土地の汚染', '忘れ去られること', '無礼な振る舞い'],
        lore: `我は${placeDetails.displayName || 'この地'}の鼓動。地の理に従い、道を示さん。`,
        imageUrl: ''
    };
    return { character, localTraits };
}

function buildFallbackJudgeResult(userAction) {
    const score = Math.min(7, Math.max(2, Math.floor(userAction.length / 10) + 2));
    return {
        judges: {
            tradition: { character_fit: 1, challenge_fit: 1, local_specificity: 1, total_score: 3, verdict: "success", comment: "まずまずの対応と言える。" },
            festival: { character_fit: 1, challenge_fit: 2, local_specificity: 0, total_score: 3, verdict: "success", comment: "勢いは感じられる！" },
            guardian: { character_fit: 2, challenge_fit: 1, local_specificity: 1, total_score: 4, verdict: "success", comment: "土地の調和は保たれている。" }
        },
        majority_verdict: score >= 4 ? "success" : "partial"
    };
}

/**
 * Generate Character and Local Traits using Gemini 1.5 Flash via REST API
 */
export async function generateCharacter(placeDetails, userLocalInfo) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent`;
    if (!GEMINI_API_KEY) {
        console.warn('GEMINI_API_KEY is missing, using fallback character generation');
        return buildFallbackCharacter(placeDetails);
    }

    const prompt = `
    あなたは『YAOYOROZU』の世界観設定担当です。
    以下の情報を元に、その土地の精霊や神格（八百万の神）である魅力的なキャラクターを1体作成してください。

    【入力情報】
    地名: ${placeDetails.displayName}
    住所: ${placeDetails.address}
    地域の概要: ${placeDetails.summary || "情報なし"}
    地域の種類: ${placeDetails.types?.join(', ') || ""}
    ユーザーからの追加情報: ${userLocalInfo || "特になし"}

    【作成ルール】
    1. 地名や地域の歴史、特産品、伝説を反映させてください。
    2. 名前は日本語で、読みをカッコ内に含めてください（例：霧舞ノ翁 (きりまいのおきな)）。
    3. JSONフォーマットで出力してください。

    【出力スキーマ】
    {
      "name": "キャラクター名",
      "tags": ["タグ1", "タグ2", "タグ3"],
      "persona": "人格・振る舞い",
      "strengths": ["強み1", "強み2", "強み3"],
      "taboo": ["禁忌1", "禁忌2", "禁忌3"],
      "lore": "詠唱/伝承テキスト",
      "localTraits": "土地の解説"
    }
  `;

    const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            responseMimeType: "application/json"
        }
    };

    try {
        const response = await axios.post(url, body, {
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': GEMINI_API_KEY,
                'Referer': REFERER
            }
        });

        const text = response.data.candidates[0].content.parts[0].text;
        const json = JSON.parse(text);

        const { localTraits, ...character } = json;
        return { character, localTraits };
    } catch (error) {
        console.warn('Gemini API failed, using smart fallback...', error.message);
        return buildFallbackCharacter(placeDetails);
    }
}

/**
 * Generate Character Image
 */
export async function generateCharacterImage(characterData) {
    try {
        if (!GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing');

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`;
        const prompt = `
        Create one high-quality character portrait illustration.
        Style: anime fantasy, clean background, no text, no watermark.
        Character name: ${characterData?.name || 'Unnamed spirit'}
        Character tags: ${(characterData?.tags || []).join(', ')}
        Persona: ${characterData?.persona || ''}
        Strengths: ${(characterData?.strengths || []).join(', ')}
        Lore hint: ${characterData?.lore || ''}
      `;

        const body = {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                responseModalities: ['TEXT', 'IMAGE']
            }
        };

        const resp = await axios.post(url, body, {
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': GEMINI_API_KEY,
                'Referer': REFERER
            },
            timeout: 45000
        });

        const imagePart = resp.data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
        if (!imagePart) throw new Error('No inline image found in response');

        const mime = imagePart.inlineData.mimeType || 'image/png';
        const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
        const imageBytes = Buffer.from(imagePart.inlineData.data, 'base64');
        return await persistImageBytes(imageBytes, ext);
    } catch (error) {
        console.warn('Image generation failed, using fallback image...', error.message);
        try {
            const seed = buildFallbackSeed(characterData);
            const sourceUrl = `https://picsum.photos/seed/${seed}/1024/1024`;
            return await persistImageFromUrl(sourceUrl);
        } catch (fallbackError) {
            console.warn('Fallback image fetch failed, returning remote fallback URL...', fallbackError.message);
            return 'https://images.unsplash.com/photo-1548013146-72479768bada?q=80&w=1000&auto=format&fit=crop';
        }
    }
}

/**
 * Judge Action with 3 AI Personas
 */
export async function judgeAction(character, event, userAction) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent`;
    if (!GEMINI_API_KEY) {
        console.warn('GEMINI_API_KEY is missing, using fallback judge');
        return buildFallbackJudgeResult(userAction);
    }

    const prompt = `
    あなたは3人の異なる個性を持つAI審査員です。
    キャラクターの行動を、それぞれの視点から10点満点（各項目配点あり）で判定してください。

    【キャラクター設定】
    名前: ${character.name}
    能力: ${character.strengths.join(', ')}
    禁忌: ${character.taboo.join(', ')}

    【状況】
    イベント: ${event.text}
    プレイヤーの行動: ${userAction}

    【審査員】
    1. 「伝承の語り部」: 伝統的・伝説的な妥当性を重視
    2. 「祭りの盛り上げ役」: 行動の熱量や土地への貢献を重視
    3. 「土地の守護霊」: 安全性や禁忌の遵守を重視

    【判定基準】
    - character_fit (0-2): キャラクターらしいか
    - challenge_fit (0-2): 課題を解決できているか
    - local_specificity (0-3): 土地柄を活かしているか (配点高め)
    - total_score: 上記合計 (0-7)

    【出力スキーマ】
    {
      "judges": {
        "tradition": { "character_fit": 0, "challenge_fit": 0, "local_specificity": 0, "total_score": 0, "verdict": "success", "comment": "..." },
        "festival": { "character_fit": 0, "challenge_fit": 0, "local_specificity": 0, "total_score": 0, "verdict": "success", "comment": "..." },
        "guardian": { "character_fit": 0, "challenge_fit": 0, "local_specificity": 0, "total_score": 0, "verdict": "success", "comment": "..." }
      },
      "majority_verdict": "success" (great_success, success, partial, fail)
    }
    JSONフォーマットで返してください。
  `;

    try {
        const response = await axios.post(url, {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
        }, {
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': GEMINI_API_KEY,
                'Referer': REFERER
            }
        });

        return JSON.parse(response.data.candidates[0].content.parts[0].text);
    } catch (error) {
        console.warn('Judge API failed, using fallback score...');
        return buildFallbackJudgeResult(userAction);
    }
}
