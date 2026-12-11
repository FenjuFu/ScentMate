import { localizeScentName } from '../js/data.js';
import { ingredientProductLabel, ingredientSourceBrand, ingredientSourceHosts, matchesIngredientBrand, normalize, productLabel, references } from './advisor-sources.js';
import { combinationDirectoryProduct, missingCommunityDomains } from './community-notes.js';

const storefronts = ['eu.smnovella.com', 'us.smnovella.com', 'www.dsanddurga.com', 'www.fueguia.eu'];
const supplementarySites = new Map([
    ['harrods.com', 'retailer'], ['noseparis.com', 'retailer'], ['sephora.com', 'retailer'],
    ['nosetime.com', 'directory'], ['fragrantica.com', 'directory'], ['parfumo.com', 'directory'], ['basenotes.com', 'directory'],
    ['nstperfume.com', 'editorial'], ['boisdejasmin.com', 'editorial'], ['cafleurebon.com', 'editorial'],
    ['marieclaire.com.tw', 'editorial'], ['reddit.com', 'discussion'], ['xiaohongshu.com', 'discussion']
]);
const concentrations = /\b(?:eau de (?:parfum|toilette|cologne)|extrait(?: de parfum)?|parfum)$/;
const otherProductTypes = /^(?:perfume oil|fragrance oil|diffuser|room spray|candle|body (?:lotion|cream)|gift set)$/;
const sitemapCache = new Map();
const layers = new Map([
    ['top', 'top'], ['top notes', 'top'], ['head notes', 'top'], ['前调', 'top'],
    ['heart', 'middle'], ['heart notes', 'middle'], ['middle notes', 'middle'], ['中调', 'middle'],
    ['base', 'base'], ['base notes', 'base'], ['后调', 'base'],
    ['notes', 'published'], ['fragrance notes', 'published'], ['香调', 'published']
]);

function withoutConcentration(label) {
    return label.replace(concentrations, '').trim();
}

function sameProduct(requested, canonical) {
    return canonical === requested || withoutConcentration(canonical) === requested;
}

function productIdentity(title, brand) {
    const [name, subheading] = title.split(/\s*[|⋅·–—:]\s*|\s+-\s+/, 2);
    const edition = subheading ? productLabel(subheading) : '';
    const displayName = concentrations.test(edition) || otherProductTypes.test(edition)
        ? name.trim() + ' ' + subheading.trim() : name.trim();
    return { label: ingredientProductLabel(displayName, brand), displayName };
}

function safeProductURL(value, origin) {
    if (typeof value !== 'string' || value.length > 1500 || !URL.canParse(value, origin)) return;
    const url = new URL(value, origin);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !ingredientSourceBrand(url.hostname)) return;
    return url;
}

function decodeHtml(text) {
    return text.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|nbsp|ndash|rsquo|lsquo);/gi, (entity, key) => {
        if (key[0] !== '#') {
            return { amp: '&', quot: '"', apos: "'", nbsp: ' ', ndash: '–', rsquo: '’', lsquo: '‘' }[key.toLowerCase()] || entity;
        }
        const hex = key[1].toLowerCase() === 'x';
        const value = Number.parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
        return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : entity;
    });
}

function plainText(html) {
    return decodeHtml(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function cleanNotes(items) {
    if (!Array.isArray(items)) return [];
    const values = items.filter(note => typeof note === 'string').map(note => note.trim())
        .filter(note => note && note.length <= 32 && !/[<>\n]/.test(note));
    return [...new Set(values)].slice(0, 8);
}

async function readLimitedText(response) {
    if (!response.ok || !response.body) return '';
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let content = '';
    try {
        while (content.length < 1250000) {
            const { done, value } = await reader.read();
            if (done) break;
            content += decoder.decode(value, { stream: true });
        }
        return content + decoder.decode();
    } finally {
        await reader.cancel();
    }
}

export async function readProductPage(url) {
    const response = await fetch(url, {
        redirect: 'error', signal: AbortSignal.timeout(5000),
        headers: { Accept: 'text/html' }
    });
    if (!response.headers.get('content-type')?.includes('text/html')) return;
    const html = await readLimitedText(response);
    if (!html) return;
    const rawTitle = decodeHtml(html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1] || '');
    const markup = html.replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
    return { rawTitle, title: productLabel(rawTitle), content: normalize(plainText(markup)), html, markup };
}

function declaredNoteLists(markup) {
    const notes = {};
    const groups = /<(h[2-6]|p|strong)\b[^>]*>\s*([^<]{1,30})\s*<\/\1>\s*<(?:ul|ol)\b[^>]*>([\s\S]{1,1600}?)<\/(?:ul|ol)>/gi;
    for (const [, , heading, list] of markup.matchAll(groups)) {
        const layer = layers.get(normalize(heading));
        if (layer && !notes[layer]?.length) {
            notes[layer] = cleanNotes([...list.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(([, item]) => plainText(item)));
        }
    }
    return notes;
}

function santaMariaNotes(page, productID, path) {
    const script = page.html.match(/<script\b[^>]*\bid=["']stape-product-data["'][^>]*>\s*([\s\S]+?)<\/script>/i);
    if (!script) return declaredNoteLists(page.markup);
    const product = JSON.parse(script[1]);
    if ((productID != null && String(product.id) !== String(productID)) || product.url !== path) return {};
    const notes = product.metafields?.custom;
    return {
        top: cleanNotes(notes?.new_notes_top),
        middle: cleanNotes(notes?.new_notes_middle),
        base: cleanNotes(notes?.new_notes_base)
    };
}

function fueguiaNotes(page) {
    const labels = /(?:\bTonic note|\bDominant note|\bSub\s*Dominant(?: note)?):\s*<strong\b[^>]*>([^<]{1,70})<\/strong>/gi;
    return { published: cleanNotes([...page.markup.matchAll(labels)].map(([, note]) => plainText(note))) };
}

function withEvidence(brand, name, url, notes) {
    if (Object.values(notes).some(list => list.length)) return { brand, name, url: url.href, notes };
}

async function findStorefrontMatches(host, query, name) {
    const searchTerm = productLabel(query) === name
        ? query.replace(/\s+(?:eau de (?:parfum|toilette|cologne)|extrait(?: de parfum)?|parfum|edp|edt|edc)$/i, '')
        : withoutConcentration(name);
    const url = new URL('https://' + host + '/search/suggest.json');
    url.search = new URLSearchParams({
        q: searchTerm, 'resources[type]': 'product', 'resources[limit]': '8'
    }).toString();
    const response = await fetch(url, {
        redirect: 'error', signal: AbortSignal.timeout(4500), headers: { Accept: 'application/json' }
    });
    if (!response.ok) return [];
    const matches = (await response.json()).resources?.results?.products;
    return Array.isArray(matches) ? matches.slice(0, 8) : [];
}

async function readSitemap(url) {
    const response = await fetch(url, {
        redirect: 'error', signal: AbortSignal.timeout(4200),
        headers: { Accept: 'application/xml, text/xml' }
    });
    return readLimitedText(response);
}

async function findSitemapMatches(host, name) {
    const origin = 'https://' + host;
    let catalog = sitemapCache.get(host);
    if (!catalog || catalog.expires <= Date.now()) {
        const index = await readSitemap(new URL('/sitemap.xml', origin));
        const feeds = [...index.matchAll(/<loc>([^<]+)<\/loc>/gi)].flatMap(([, value]) => {
            const feed = safeProductURL(decodeHtml(value), origin);
            return feed?.origin === origin && /^\/sitemap_products_\d+\.xml$/.test(feed.pathname) ? [feed] : [];
        });
        const maps = await Promise.allSettled(feeds.slice(0, 4).map(readSitemap));
        const items = maps.flatMap(map => map.status === 'fulfilled'
            ? [...map.value.matchAll(/<url>([\s\S]*?)<\/url>/gi)].flatMap(([, row]) => {
                const url = row.match(/<loc>([^<]+)<\/loc>/i)?.[1];
                const title = row.match(/<image:title>([^<]+)<\/image:title>/i)?.[1];
                return url && title ? [{ url: decodeHtml(url), title: decodeHtml(title) }] : [];
            }) : []);
        catalog = { items, expires: Date.now() + 10 * 60 * 1000 };
        if (items.length) sitemapCache.set(host, catalog);
    }
    const label = withoutConcentration(name);
    return catalog.items.filter(item => withoutConcentration(productLabel(item.title)) === label).slice(0, 4);
}

async function verifyStorefrontMatches(matches, host, brand, name) {
    const origin = 'https://' + host;
    for (const item of matches) {
        if (typeof item?.title !== 'string' || withoutConcentration(productLabel(item.title)) !== withoutConcentration(name)) continue;
        const type = typeof item.type === 'string' ? productLabel(item.type) : '';
        if (type && !/^(?:fragrances?|perfume|eau de (?:parfum|toilette|cologne)|extrait(?: de parfum)?)$/.test(type)) continue;
        const product = safeProductURL(item.url, origin);
        if (!product || product.origin !== origin || !/^\/products\/[a-z0-9-]+\/?$/i.test(product.pathname)) continue;
        product.search = '';
        product.hash = '';
        const page = await readProductPage(product);
        if (!page) continue;
        const identity = productIdentity(page.rawTitle, brand);
        const fueguiaPerfume = brand === 'Fueguia 1833' && (!type || type === 'perfume') &&
            identity.label === productLabel(item.title) + ' perfume oil' && name === productLabel(item.title);
        if (!sameProduct(name, identity.label) && !fueguiaPerfume) continue;

        let notes;
        if (brand === 'Santa Maria Novella') notes = santaMariaNotes(page, item.id, product.pathname);
        else if (brand === 'Fueguia 1833') notes = fueguiaNotes(page);
        else notes = declaredNoteLists(page.markup);
        const result = withEvidence(brand, fueguiaPerfume ? item.title : identity.displayName, product, notes);
        if (result) return result;
    }
}

async function findInStore(host, query) {
    const brand = ingredientSourceBrand(host);
    const name = ingredientProductLabel(query, brand);
    try {
        const matches = await findStorefrontMatches(host, query, name);
        const verified = await verifyStorefrontMatches(matches, host, brand, name);
        if (verified) return verified;
    } catch { /* The public product sitemap can recover from storefront search failures. */ }
    const matches = await findSitemapMatches(host, name);
    return verifyStorefrontMatches(matches, host, brand, name);
}

export async function lookupStorefront({ name, brand }) {
    const hosts = storefronts.filter(host => !brand || matchesIngredientBrand(brand, ingredientSourceBrand(host)));
    if (brand && hosts.length) {
        try {
            return await Promise.any(hosts.map(async host => {
                const product = await findInStore(host, name);
                if (!product) throw new Error('No verified product');
                return product;
            }));
        } catch {
            return;
        }
    }
    const matches = await Promise.allSettled(hosts.map(host => findInStore(host, name)));
    const products = matches.flatMap(match => match.status === 'fulfilled' && match.value ? [match.value] : []);
    if (new Set(products.map(product => product.brand + ' ' + productLabel(product.name))).size === 1) return products[0];
}

function markdownNoteLists(content) {
    if (typeof content !== 'string') return {};
    const notes = {};
    const blocks = /^(?:#{1,6}\s+|\*\*)?([^\r\n:*]{1,25})(?:\*\*)?[:：]?\s*\r?\n((?:\s*[-*+] +[^\r\n]+(?:\r?\n|$)){1,8})/gm;
    for (const [, title, list] of content.slice(0, 180000).matchAll(blocks)) {
        const layer = layers.get(normalize(title));
        if (layer && !notes[layer]?.length) {
            notes[layer] = cleanNotes([...list.matchAll(/^\s*[-*+]\s+([^\r\n]+)/gm)].map(([, note]) => note.replace(/\*\*/g, '')));
        }
    }
    return notes;
}

async function searchTavily(query, apiKey, domains = [], maxResults = 8) {
    const response = await fetch('https://api.tavily.com/search', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(6500),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
        body: JSON.stringify({
            query,
            search_depth: 'basic', auto_parameters: false, max_results: maxResults, include_raw_content: 'markdown',
            ...(domains.length ? { include_domains: domains } : {})
        })
    });
    if (!response.ok) return;
    const { results } = await response.json();
    if (!Array.isArray(results)) return;
    return results.slice(0, maxResults);
}

export async function lookupNoteCombination(notes, apiKey) {
    const noteKey = note => normalize(localizeScentName(note, 'zh'));
    const required = notes.map(noteKey);
    const containsAll = labels => {
        const listed = new Set(labels.map(noteKey));
        return required.every(note => listed.has(note));
    };
    const catalog = references.filter(ref => containsAll([
        ...Object.values(ref.pyramid || {}).flat(), ...(ref.published || [])
    ]));
    if (catalog.length || !apiKey) {
        return catalog.slice(0, 6).map(({ name, brand, url }) => ({ name, brand, url }));
    }

    const query = notes.map(note => localizeScentName(note, 'en')).join(' ') + ' perfume notes';
    const indexed = await searchTavily(query, apiKey, ['fragrantica.com', 'parfumo.com']);
    if (!indexed) throw new Error('combination-index-unavailable');
    const matches = new Map();
    for (const item of indexed) {
        const product = combinationDirectoryProduct(item);
        if (!product || !containsAll(product.notes)) continue;
        const { name, brand, url } = product;
        matches.set(normalize(brand + ' ' + name), { name, brand, url });
    }
    return [...matches.values()].slice(0, 6);
}

export function searchCommunityDirectories(lookup, apiKey, priorResults) {
    const name = lookup.name.replace(/\bedp\b/gi, 'Eau de Parfum').replace(/\bedt\b/gi, 'Eau de Toilette')
        .replace(/\bedc\b/gi, 'Eau de Cologne');
    return searchTavily([lookup.brand, name, 'perfume top heart base notes'].join(' '), apiKey,
        missingCommunityDomains(lookup, priorResults), 14);
}

export async function lookupWebIndex(lookup, apiKey) {
    if (!apiKey) return;
    const domains = lookup.brand ? ingredientSourceHosts(lookup.brand) : [];
    const brand = ingredientSourceBrand(domains[0] || '') || lookup.brand;
    const results = await searchTavily([brand, lookup.name, 'fragrance notes'].filter(Boolean).join(' '), apiKey,
        domains.length ? [...domains, ...supplementarySites.keys()] : []);
    if (!results) return;
    const matches = results.slice(0, 8).flatMap(item => {
        const url = safeProductURL(item?.url);
        if (!url || typeof item.title !== 'string') return [];
        const brand = ingredientSourceBrand(url.hostname);
        if (lookup.brand && !matchesIngredientBrand(lookup.brand, brand)) return [];
        const requested = ingredientProductLabel(lookup.name, brand);
        const indexed = productIdentity(item.title, brand);
        return sameProduct(requested, indexed.label) ? [{ url, brand, requested, indexed, content: item.raw_content }] : [];
    });

    const checked = await Promise.allSettled(matches.slice(0, 3).map(async ({ url, brand, requested, indexed, content }) => {
        let page;
        try { page = await readProductPage(url); } catch { /* The index may have an accessible copy. */ }
        const identity = page ? productIdentity(page.rawTitle, brand) : indexed;
        if (!sameProduct(requested, identity.label)) return;
        const live = page && withEvidence(brand, identity.displayName, url, declaredNoteLists(page.markup));
        return live || withEvidence(brand, identity.displayName, url, markdownNoteLists(content));
    }));
    const products = checked.flatMap(match => match.status === 'fulfilled' && match.value ? [match.value] : []);
    const verified = new Set(products.map(product => product.brand + ' ' + productLabel(product.name))).size === 1
        ? products[0] : undefined;
    return { verified, references: supplementaryLinks(results, lookup.name, brand), results, brand };
}

function supplementaryLinks(results, name, brand) {
    const product = withoutConcentration(ingredientProductLabel(name, brand));
    const brandLabel = normalize(brand);
    const links = new Map();
    if (product.length < 2 || !brandLabel) return [];
    for (const item of results) {
        if (typeof item?.url !== 'string' || item.url.length > 1500 || !URL.canParse(item.url) || typeof item.title !== 'string') continue;
        const url = new URL(item.url);
        const category = supplementarySites.get(url.hostname.replace(/^www\./, ''));
        if (!category || url.protocol !== 'https:' || url.username || url.password || url.port) continue;
        const title = ' ' + normalize(item.title) + ' ';
        const snippet = ' ' + normalize(String(item.content || '').slice(0, 1800)) + ' ';
        if (!title.includes(' ' + product + ' ') || (!title.includes(' ' + brandLabel + ' ') && !snippet.includes(' ' + brandLabel + ' '))) continue;
        if (!links.has(category)) links.set(category, { url: url.href, category });
    }
    return [...links.values()];
}
