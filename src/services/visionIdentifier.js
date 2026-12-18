const VISION_KEY_STORAGE = 'sparegrid_vision_api_key';

const SYSTEM_PROMPT = `You are an industrial spare-parts inspection assistant.
Analyze the uploaded photograph carefully and extract ONLY what is actually visible in the image.
Never invent, guess, or default to any part (such as a bearing) if it is not clearly shown.
Do NOT include confidence percentages or scores.

Return strict JSON matching this schema:
{
  "identified": boolean,
  "partCategory": string | null,
  "manufacturer": string | null,
  "modelNumber": string | null,
  "partName": string | null,
  "visibleSpecifications": string[],
  "unclearReason": string | null,
  "requestedInfo": string[]
}

Rules:
- Set "identified": true only if you can clearly determine the industrial part type or markings in the photo.
- If the photo is blurry, lacks visible part markings, is too dark, or is not an identifiable industrial part, set "identified": false, explain why in "unclearReason", and list 2-4 specific details the user should provide or photograph in "requestedInfo" (for example: closer photo of nameplate/stamping, outer/inner dimensions, voltage rating, or manufacturer name).
- Keep "partCategory" aligned where applicable with: Bearings, Sensors, Valves, Belts, Seals, Fasteners, Motors, Hydraulics, Electrical, Tools, or another accurate industrial category.`;

export function getConfiguredVisionKey() {
  const envGemini = (
    import.meta.env.VITE_GEMINI_API_KEY ||
    import.meta.env.GEMINI_API_KEY ||
    ''
  ).trim();
  const envOpenAi = (
    import.meta.env.VITE_OPENAI_API_KEY ||
    import.meta.env.OPENAI_API_KEY ||
    ''
  ).trim();
  let storedKey = '';
  try {
    storedKey = localStorage.getItem(VISION_KEY_STORAGE)?.trim() || '';
  } catch {
    storedKey = '';
  }

  if (storedKey) {
    return {
      provider: storedKey.startsWith('sk-') ? 'openai' : 'gemini',
      apiKey: storedKey,
    };
  }

  // Prefer standard AIza Gemini key or OpenAI sk- key
  if (envGemini.startsWith('AIza')) {
    return { provider: 'gemini', apiKey: envGemini };
  }
  if (envOpenAi) {
    return { provider: 'openai', apiKey: envOpenAi };
  }
  if (envGemini) {
    return { provider: 'gemini', apiKey: envGemini };
  }

  return { provider: null, apiKey: '' };
}

export function saveVisionApiKey(apiKey) {
  try {
    if (apiKey?.trim()) {
      localStorage.setItem(VISION_KEY_STORAGE, apiKey.trim());
    } else {
      localStorage.removeItem(VISION_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
      resolve({ dataUrl, base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function normalizeExtraction(parsed) {
  return {
    identified: Boolean(parsed?.identified),
    partCategory: parsed?.partCategory ? String(parsed.partCategory).trim() : null,
    manufacturer: parsed?.manufacturer ? String(parsed.manufacturer).trim() : null,
    modelNumber: parsed?.modelNumber ? String(parsed.modelNumber).trim() : null,
    partName: parsed?.partName ? String(parsed.partName).trim() : null,
    visibleSpecifications: Array.isArray(parsed?.visibleSpecifications)
      ? parsed.visibleSpecifications.map((s) => String(s).trim()).filter(Boolean)
      : [],
    unclearReason: parsed?.unclearReason ? String(parsed.unclearReason).trim() : null,
    requestedInfo: Array.isArray(parsed?.requestedInfo)
      ? parsed.requestedInfo.map((s) => String(s).trim()).filter(Boolean)
      : [],
  };
}

function parseJsonFromText(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function analyzeWithGemini({ apiKey, base64, mimeType }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Gemini API returned ${response.status}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Vision model returned an empty response.');
  }
  return normalizeExtraction(parseJsonFromText(text));
}

async function analyzeWithOpenAI({ apiKey, dataUrl }) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Inspect this industrial part photograph and return the JSON.' },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `OpenAI API returned ${response.status}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('Vision model returned an empty response.');
  }
  return normalizeExtraction(parseJsonFromText(text));
}

/** Sends the uploaded photograph to an actual vision model and returns structured extracted attributes. */
export async function identifyPartFromPhoto(file, overrideApiKey = '') {
  const { dataUrl, base64, mimeType } = await readFileAsBase64(file);
  const configured = overrideApiKey.trim()
    ? {
        provider: overrideApiKey.trim().startsWith('sk-') ? 'openai' : 'gemini',
        apiKey: overrideApiKey.trim(),
      }
    : getConfiguredVisionKey();

  if (!configured.apiKey) {
    const err = new Error('MISSING_VISION_API_KEY');
    err.code = 'MISSING_VISION_API_KEY';
    throw err;
  }

  const extraction =
    configured.provider === 'openai'
      ? await analyzeWithOpenAI({ apiKey: configured.apiKey, dataUrl })
      : await analyzeWithGemini({ apiKey: configured.apiKey, base64, mimeType });

  return { extraction, previewUrl: dataUrl, provider: configured.provider };
}

/** Matches extracted vision attributes against both warehouse inventory and network catalog databases. */
export function matchExtractedPartToDatabase(extracted, { catalogParts = [], inventory = [] }) {
  if (!extracted) return { inventoryMatches: [], catalogMatches: [] };

  const tokens = [
    extracted.modelNumber,
    extracted.manufacturer,
    extracted.partName,
    extracted.partCategory,
    ...(extracted.visibleSpecifications || []),
  ]
    .filter(Boolean)
    .flatMap((val) =>
      String(val)
        .toLowerCase()
        .split(/[\s,/]+/)
    )
    .filter((tok) => tok.length >= 2);

  const uniqueTokens = [...new Set(tokens)];
  const modelNeedle = (extracted.modelNumber || '').trim().toLowerCase();
  const categoryNeedle = (extracted.partCategory || '').trim().toLowerCase();

  const scoreRecord = (fieldsText, recordCategory = '', compatible = []) => {
    const text = `${fieldsText} ${compatible.join(' ')}`.toLowerCase();
    let score = 0;

    if (modelNeedle && text.includes(modelNeedle)) {
      score += 10;
    }
    if (categoryNeedle && recordCategory.toLowerCase() === categoryNeedle) {
      score += 3;
    }
    for (const tok of uniqueTokens) {
      if (text.includes(tok)) score += 1;
    }
    return score;
  };

  const inventoryMatches = inventory
    .map((item) => ({
      item,
      score: scoreRecord(`${item.sku} ${item.name} ${item.category} ${item.condition}`, item.category),
    }))
    .filter((entry) => entry.score >= (modelNeedle ? 3 : 2))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  const catalogMatches = catalogParts
    .map((part) => ({
      part,
      score: scoreRecord(
        `${part.sku} ${part.name} ${part.brand} ${part.category} ${part.specs}`,
        part.category,
        part.compatibleWith || []
      ),
    }))
    .filter((entry) => entry.score >= (modelNeedle ? 3 : 2))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.part);

  return { inventoryMatches, catalogMatches };
}
