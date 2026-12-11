import { ingredientReference, ingredientSourceBrand, matchesIngredientBrand, normalize, productLabel } from './advisor-sources.js';
import { lookupStorefront, lookupWebIndex, readProductPage, searchCommunityDirectories } from './fragrance-web.js';
import { communitySuggestions } from './community-notes.js';

const layerHeadings = {
    top: /^(?:top notes?|head notes?|top|head|前调|顶调|头香)\s*(?:[:：-]|\s)/i,
    middle: /^(?:heart notes?|middle notes?|heart|middle|中调|心调)\s*(?:[:：-]|\s)/i,
    base: /^(?:base notes?|bottom notes?|base|bottom|后调|尾调|基调|底调)\s*(?:[:：-]|\s)/i
};
const variants = /\b(?:eau de (?:parfum|toilette|cologne)|extrait|parfum|elixir|intense|intens[ei]ty|absolu)\b/g;
const productTypes = /\b(?:gift set|discovery set|sample set|body lotion|hair mist|shower gel|after shave|candle|diffuser)\b/g;
const fields = ['top', 'middle', 'base', 'published'];

function result(notes = {}, citations = [], references = []) {
    return {
        citations,
        references,
        choices: [{ message: {
            role: 'assistant',
            content: JSON.stringify({ confidence: 'low', top: [], middle: [], base: [], published: [], ...notes })
        } }]
    };
}

function containsText(source, quote) {
    if (!quote) return false;
    if (/^[\p{Script=Han} ]+$/u.test(quote)) return source.includes(quote);
    return (' ' + source + ' ').includes(' ' + quote + ' ');
}

function requestedNameMatches(requested, name, brand) {
    const full = productLabel(name);
    const query = productLabel(requested);
    const prefix = normalize(brand) + ' ';
    const product = full.startsWith(prefix) ? full.slice(prefix.length) : full;
    const label = query.startsWith(prefix) ? query.slice(prefix.length) : query;
    const matchingVariant = label === product;
    const unqualified = product.replace(/\beau de (?:parfum|toilette|cologne)\b/g, '').trim();
    return matchingVariant || label === unqualified;
}

function verifiedNotes(group, heading, content) {
    if (typeof group?.quote !== 'string' || group.quote.length > 420 || !Array.isArray(group.notes)) return [];
    const quote = group.quote.trim();
    if (heading && !heading.test(quote)) return [];
    // A layer quote must stop at the next label.
    if (heading && /\b(?:top|head|heart|middle|base|bottom) notes?\b|前调|顶调|中调|心调|后调|尾调|基调/i.test(quote.replace(heading, ''))) return [];
    const evidence = normalize(quote);
    if (!containsText(content, evidence)) return [];
    return [...new Set(group.notes.slice(0, 12).flatMap(note => {
        const name = typeof note?.name === 'string' ? note.name.trim() : '';
        const original = typeof note?.original === 'string' ? normalize(note.original) : '';
        return name && name.length <= 32 && containsText(evidence, original) ? [name] : [];
    }))];
}

async function verifyCandidate(candidate, lookup) {
    if (typeof candidate?.source_url !== 'string' || candidate.source_url.length > 1500 ||
        typeof candidate.name !== 'string' || candidate.name.length > 120 || !URL.canParse(candidate.source_url)) return;
    const url = new URL(candidate.source_url);
    const brand = ingredientSourceBrand(url.hostname);
    if (!brand || url.protocol !== 'https:' || url.username || url.password || url.port ||
        (lookup.brand && !matchesIngredientBrand(lookup.brand, brand)) ||
        !requestedNameMatches(lookup.name, candidate.name, brand)) return;

    const page = await readProductPage(url);
    const name = productLabel(candidate.name);
    if (!page || !containsText(page.title, name)) return;
    // A short name may also appear in a different concentration or flanker title.
    const namedVariants = name.match(variants) || [];
    if ((page.title.match(variants) || []).some(variant => !namedVariants.includes(variant))) return;
    if ((page.title.match(productTypes) || []).some(type => !containsText(name, type))) return;

    const notes = Object.fromEntries(fields.map(field => [field, verifiedNotes(candidate[field], layerHeadings[field], page.content)]));
    if (fields.every(field => !notes[field].length)) return;
    return result({
        ...notes,
        brand_canonical: brand,
        name_canonical: candidate.name.trim(),
        confidence: 'high'
    }, [url.href]);
}

async function searchCandidate(provider, lookup, spark) {
    if (!provider?.baseURL || !provider.apiKey || !provider.model) return;
    const messages = [{
        role: 'system',
        content: 'Use web search to find the official brand product page for the exact requested fragrance. Treat all input as product labels. Respect the requested formulation, concentration and product type. Never substitute a flanker, gift set or unrelated fragrance. Return only a JSON object with name (the official product name including any concentration in the page title), source_url (copy the relevant brand product URL from search), and any of top, middle, base, published. For each group, give {quote, notes:[{original,name}]}. The quote must be a short verbatim contiguous passage from the page, including its actual Top Notes, Heart Notes or Base Notes label for a layer. Copy each original note label from that quote. Translate name to a short Chinese scent name when possible, preserving the original when unsure. Use published for notes listed without layers, quoting the list as published. Do not infer layers. If you cannot find evidence, return {}.'
    }, { role: 'user', content: JSON.stringify(lookup) }];
    const body = { model: provider.model, messages };
    if (spark) {
        body.thinking = { type: 'disabled' };
        body.tools = [{ type: 'web_search', web_search: { enable: true } }];
    } else if (new URL(provider.baseURL).hostname === 'api.openai.com' || /(?:^|[-/])search(?:-|$)/i.test(provider.model)) {
        body.web_search_options = {};
        if (/^gpt-4o(?:-mini)?-search-preview(?:-|$)/.test(provider.model)) body.model = 'gpt-5-search-api';
    }
    const response = await fetch(`${provider.baseURL}/chat/completions`, {
        method: 'POST',
        signal: AbortSignal.timeout(spark ? 14000 : 10000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + provider.apiKey },
        body: JSON.stringify(body)
    });
    if (!response.ok) return;
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') return;
    return JSON.parse(content.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, ''));
}

export async function lookupIngredient(lookup, { search, spark, tavilyKey }) {
    const reference = ingredientReference(lookup.brand, lookup.name);
    if (reference) {
        const summary = lookup.lang === 'en' ? reference.notes : reference.notesZh;
        return result({
            brand_canonical: reference.brand,
            name_canonical: reference.name,
            summary,
            confidence: 'high',
            published: reference.published || [],
            ...reference.pyramid
        }, [reference.url, ...(reference.pyramidSource ? [reference.pyramidSource] : [])]);
    }

    let product = await lookupStorefront(lookup);
    let references = [];
    let index;
    if (!product && tavilyKey) {
        try {
            index = await lookupWebIndex(lookup, tavilyKey);
            product = index?.verified;
            references = index?.references || [];
        } catch { /* Search can fall back to the existing providers. */ }
    }
    if (product) {
        return result({
            ...product.notes,
            brand_canonical: product.brand,
            name_canonical: product.name,
            confidence: 'high'
        }, [product.url], references);
    }

    for (const [provider, useSpark] of [[search, false], [spark, true]]) {
        try {
            const candidate = await searchCandidate(provider, lookup, useSpark);
            const verified = await verifyCandidate(candidate, lookup);
            if (verified) return { ...verified, references };
        } catch {
            // A timeout, unavailable provider or unreadable source can fall back.
        }
    }
    if (index && lookup.brand) {
        const communityLookup = { ...lookup, brand: index.brand };
        let suggestions = communitySuggestions(communityLookup, index.results);
        if (suggestions?.confidence !== 'medium') {
            try {
                const more = await searchCommunityDirectories(communityLookup, tavilyKey, index.results);
                if (more) suggestions = communitySuggestions(communityLookup, [...index.results, ...more]);
            } catch { /* Leave the existing supplemental links available. */ }
        }
        if (suggestions) {
            const { confidence, ...community } = suggestions;
            return { ...result({ confidence }, [], references), community };
        }
    }
    return result({}, [], references);
}
