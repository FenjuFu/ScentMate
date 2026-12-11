import { lookupNoteCombination } from '../lib/fragrance-web.js';
import { localizeScentName } from '../js/data.js';
import { normalize, references, verifiedProducts } from '../lib/advisor-sources.js';
import { lookupIngredient } from '../lib/ingredient-search.js';

function readJsonBody(req) {
    if (!req.body) return {};
    if (typeof req.body === 'string') {
        try {
            return JSON.parse(req.body);
        } catch (error) {
            return {};
        }
    }
    return req.body;
}

function getEnv(name) {
    return String(process.env[name] || '').trim();
}

function researchResult(products, legacy) {
    if (!legacy) return { products };
    return {
        citations: products.map(p => ({ url: p.url, title: p.brand + ' · ' + p.name })),
        choices: [{ message: { role: 'assistant', content: JSON.stringify(products) } }]
    };
}

// The collection's three-fragrance shortcut can retrieve a complete, verified
// brand shortlist locally. Spark still personalizes the answer in the next call.
function shortcutProducts(question) {
    const match = /^(?:根据这一收藏夹的口味推荐三款 (.+?) 的香水|Recommend three (.+?) perfumes for this collection's taste)[.!。]?$/i.exec(question.trim());
    if (!match) return [];
    const brand = (match[1] || match[2]).toLowerCase();
    const products = references.filter(p => p.brand.toLowerCase() === brand);
    return products.length === 3 ? products : [];
}

function resolveProvider(wantsSearch) {
    const defaultBase = getEnv('AI_BASE_URL').replace(/\/$/, '');
    const defaultKey = getEnv('AI_API_KEY');
    const defaultModel = getEnv('AI_MODEL');

    const searchBase = getEnv('AI_SEARCH_BASE_URL').replace(/\/$/, '');
    const searchKey = getEnv('AI_SEARCH_API_KEY');
    const searchModel = getEnv('AI_SEARCH_MODEL');

    if (wantsSearch && searchBase) {
        return {
            mode: 'search',
            baseURL: searchBase,
            apiKey: searchKey || (searchBase === defaultBase ? defaultKey : ''),
            model: searchModel || defaultModel
        };
    }
    return {
        mode: 'default',
        baseURL: defaultBase,
        apiKey: defaultKey,
        model: defaultModel
    };
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const body = readJsonBody(req);
    const wantsSearch = body.search === true;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const last = messages.at(-1);
    const legacyAdvisor = wantsSearch && body.requireSources === true;
    const legacyInput = wantsSearch && !legacyAdvisor && typeof last?.content === 'string'
        ? readJsonBody({ body: last.content }) : null;
    const lookup = body.ingredientLookup === true ? body :
        (typeof legacyInput?.name === 'string' && typeof legacyInput.brand === 'string' ? legacyInput : null);
    const advisorResearch = body.advisorResearch === true || legacyAdvisor;
    const collectionIdentity = body.collectionIdentity === true && !wantsSearch && !advisorResearch;
    if (lookup && !advisorResearch) {
        const name = typeof lookup.name === 'string' ? lookup.name.trim().slice(0, 80) : '';
        const brand = typeof lookup.brand === 'string' ? lookup.brand.trim().slice(0, 80) : '';
        if (!name) return res.status(400).json({ error: 'Fragrance name is required' });
        const search = getEnv('AI_SEARCH_MODEL') ? resolveProvider(true) : null;
        const spark = { ...resolveProvider(false), model: 'spark-x2.6-4b' };
        const lang = lookup.lang === 'en' ? 'en' : 'zh';
        return res.status(200).json(await lookupIngredient({ name, brand, lang }, {
            search: search?.mode === 'search' ? search : null, spark, tavilyKey: getEnv('TAVILY_API_KEY')
        }));
    }
    if (body.noteCombination === true && !wantsSearch && !advisorResearch) {
        const notes = Array.isArray(body.notes) ? body.notes.slice(0, 9)
            .filter(note => typeof note === 'string')
            .map(note => localizeScentName(note.trim().slice(0, 80), 'zh')) : [];
        const unique = new Map(notes.map(note => [normalize(note), note]).filter(([key]) => key));
        if (unique.size < 2 || unique.size > 8) {
            return res.status(400).json({ error: 'Select two to eight different fragrance notes' });
        }
        try {
            const results = await lookupNoteCombination([...unique.values()], getEnv('TAVILY_API_KEY'));
            return res.status(200).json({ results });
        } catch (error) {
            const timedOut = error?.name === 'TimeoutError';
            return res.status(timedOut ? 504 : 503).json({ error: timedOut ? 'Note combination search timed out' : 'Note search is temporarily unavailable' });
        }
    }
    const provider = resolveProvider(wantsSearch && !advisorResearch);
    const { baseURL, apiKey, model, mode } = provider;
    if (!advisorResearch && body.requireSources && (mode !== 'search' || !getEnv('AI_SEARCH_MODEL'))) {
        return res.status(503).json({ error: 'Web search is not configured' });
    }

    if (!baseURL || !apiKey || !model) {
        return res.status(500).json({
            error: wantsSearch
                ? 'Search-mode AI environment variables are missing'
                : 'AI environment variables are missing',
            mode,
            missing: {
                BASE_URL: !baseURL,
                API_KEY: !apiKey,
                MODEL: !model
            }
        });
    }

    const temperature = Number.isFinite(body.temperature) ? body.temperature : 0.9;

    if (messages.length === 0) {
        return res.status(400).json({ error: 'messages is required' });
    }
    if (advisorResearch && last?.role === 'user' && typeof last.content === 'string') {
        const shortlist = shortcutProducts(last.content);
        if (shortlist.length) return res.status(200).json(researchResult(shortlist, legacyAdvisor));
    }

    const upstreamBody = { model, messages };
    const completionTimeout = collectionIdentity ? AbortSignal.timeout(45000) : undefined;
    if (collectionIdentity) {
        upstreamBody.max_tokens = 384;
        if (/^spark-x2\./i.test(model)) upstreamBody.enable_thinking = false;
    }
    if (advisorResearch) {
        upstreamBody.model = 'spark-x2.6-4b';
        upstreamBody.thinking = { type: 'disabled' };
        upstreamBody.tools = [{ type: 'web_search', web_search: { enable: true } }];
        const catalog = references.map(({ brand, name, notes }) => ({ brand, name, notes }));
        upstreamBody.messages = [{
            role: 'system', content: 'Find real fragrances matching the latest user request. Respect the requested brand and exact variant. For follow-ups resolve the brand from recent turns. Return ONLY a JSON array of at most four objects with brand, name (including concentration), url. You can select relevant entries from this verified list using their exact name and brand and null url. For other products copy a product URL from web search; never compose one. For a requested count, select that many distinct matching entries when available. A request for extra detail about one selection still allows the other matching selections. Do not fill a quota with unrelated products. Return [] if no match. Verified list: ' + JSON.stringify(catalog)
        }, { role: 'user', content: 'Select verified products for the final question in this transcript. For a question about an earlier recommendation, select that same product. Output a JSON array, even when asked about notes or concentration.\n' + JSON.stringify(messages.filter(m => m.role === 'user' || m.role === 'assistant')) }];
        upstreamBody.messages[0].content += '\nCollection scent preferences: ' + String(body.preferences || '').slice(0, 300);
    }
    // Some search-only models (e.g. OpenAI gpt-4o-search-preview) reject the
    // temperature field. Only forward it for the default chat-completions path.
    if (mode === 'default') upstreamBody.temperature = temperature;
    if (mode === 'search' && new URL(baseURL).hostname === 'api.openai.com') {
        upstreamBody.web_search_options = {};
        if (/^gpt-4o(?:-mini)?-search-preview(?:-|$)/.test(model)) upstreamBody.model = 'gpt-5-search-api';
    }

    try {
        const upstream = await fetch(`${baseURL}/chat/completions`, {
            method: 'POST',
            signal: completionTimeout,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify(upstreamBody)
        });

        const text = await upstream.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch (error) {
            data = { raw: text };
        }

        if (!upstream.ok) {
            return res.status(upstream.status).json({
                error: 'Upstream AI request failed',
                mode,
                ...(mode === 'search' ? {} : { details: data })
            });
        }

        if (advisorResearch) {
            const products = await verifiedProducts(data?.choices?.[0]?.message?.content || '');
            return res.status(200).json(researchResult(products, legacyAdvisor));
        }
        // Pass through Perplexity citations if present so the client can show sources.
        if (Array.isArray(data?.citations) && !data?.choices?.[0]?.citations) {
            try { data.choices[0].citations = data.citations; } catch {}
        }

        return res.status(200).json(data);
    } catch (error) {
        if (completionTimeout?.aborted) {
            return res.status(504).json({ error: 'Collection AI request timed out' });
        }
        return res.status(502).json({
            error: 'AI proxy request failed',
            mode,
            details: error instanceof Error ? error.message : String(error)
        });
    }
}
