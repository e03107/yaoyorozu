import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });
const REFERER = process.env.API_REFERER || 'http://localhost:5173/';

/**
 * Google Places API (New) - Search Text
 * Ref: https://developers.google.com/maps/documentation/places/web-service/text-search
 */
export async function getPlaceDetails(placeName) {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
        console.warn('GOOGLE_PLACES_API_KEY is missing');
        return null;
    }

    const url = 'https://places.googleapis.com/v1/places:searchText';
    const headers = {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.editorialSummary,places.types,places.location',
        'Referer': REFERER
    };

    const body = {
        textQuery: placeName,
        languageCode: 'ja'
    };

    try {
        const response = await axios.post(url, body, { headers });
        const places = response.data.places;

        if (places && places.length > 0) {
            // Return the most relevant first result
            const p = places[0];
            return {
                displayName: p.displayName?.text,
                address: p.formattedAddress,
                summary: p.editorialSummary?.text,
                types: p.types,
                location: p.location
            };
        }
        return null;
    } catch (error) {
        console.error('Places API Error:', error.response?.data || error.message);
        return null;
    }
}
