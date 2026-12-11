import { localizeScentName } from '../js/data.js';
import { normalize, productLabel } from './advisor-sources.js';

const productPaths = new Map([
    ['nosetime.com', /^\/xiangshui\/\d+[^/]*\.html$/i],
    ['fragrantica.com', /^\/perfume\/[^/]+\/[^/]+\.html$/i],
    ['parfumo.com', /^\/perfumes\/[^/]+\/[^/]+\/?$/i]
]);
export const communityDomains = [...productPaths.keys()];

const editionLabels = new Map([
    ['eau de parfum', 'Eau de Parfum'], ['淡香精', 'Eau de Parfum'], ['浓香水', 'Eau de Parfum'],
    ['eau de toilette', 'Eau de Toilette'], ['淡香水', 'Eau de Toilette'],
    ['eau de cologne', 'Eau de Cologne'], ['古龙水', 'Eau de Cologne'],
    ['extrait de parfum', 'Extrait de Parfum'], ['pure parfum', 'Extrait de Parfum'], ['纯香精', 'Extrait de Parfum']
]);
const editionEn = /\b(?:extrait de parfum|eau de (?:parfum|toilette|cologne)|pure parfum)\b/g;
const editionZh = /淡香精|浓香水|淡香水|古龙水|纯香精/g;
const layerLabels = {
    top: /^(?:top(?: notes?)?|前调|顶调)$/i,
    middle: /^(?:heart(?: notes?)?|middle(?: notes?)?|中调|心调)$/i,
    base: /^(?:base(?: notes?)?|后调|尾调|基调)$/i
};
const labelAliases = new Map([
    ['citruses', 'Citrus'], ['cedarwood', 'Cedar'], ['orange blossoms', 'Orange Blossom']
]);

function separateEdition(value) {
    const label = productLabel(value);
    const editions = [...new Set([...(label.match(editionEn) || []), ...(label.match(editionZh) || [])]
        .map(phrase => editionLabels.get(phrase)))];
    return {
        name: label.replace(editionEn, ' ').replace(editionZh, ' ').replace(/\s+/g, ' ').trim(),
        edition: editions.length === 1 ? editions[0] : undefined,
        ambiguous: editions.length > 1
    };
}

function productWithoutBrand(label, brand) {
    return (' ' + label + ' ').replace(' ' + brand + ' ', ' ').trim().replace(/^by\s+|\s+by$/g, '').trim();
}

function matchingProduct(item, request, brand, directory) {
    const title = item.title.split(/»|\||\s+[-–—]\s+|香水时代/, 1)[0];
    const titleIdentity = separateEdition(title);
    const heading = item.raw_content.slice(0, 10000).match(/^#\s+([^\r\n]{1,150})$/m)?.[1];
    const { name, edition } = titleIdentity.edition || titleIdentity.ambiguous || !heading ? titleIdentity : separateEdition(heading);
    const titleName = name.replace(/(?:\s+(?:perfume|fragrance|\d{4}))+$/i, '').replace(/香水$/, '').trim();
    if (!edition || (request.edition && request.edition !== edition) ||
        !(' ' + titleName + ' ').includes(' ' + brand + ' ')) return;
    if (request.name === productWithoutBrand(titleName, brand)) return edition;
    if (directory === 'nosetime.com') {
        const [localizedName, englishName] = titleName.split(' ' + brand + ' ');
        if (englishName === request.name && /^[\p{Script=Han}\s]+$/u.test(localizedName)) return edition;
    }
}

function stripMarkdown(text) {
    return text.replace(/!?\[([^\]]*)\]\(https?:\/\/[^\s)]+(?:\s+"[^"]*")?\)/g, '$1')
        .replace(/\*\*|__|&nbsp;|&amp;/g, value => value === '&amp;' ? '&' : value === '&nbsp;' ? ' ' : '');
}

function splitNotes(text, separateChinese = false) {
    const pieces = text.split(/\s*[,，、;；·|]\s*|\s+and\s+/i);
    return pieces.flatMap(piece => {
        const note = piece.trim().replace(/[。.!！]+$/, '');
        return separateChinese && /^[\p{Script=Han}\s]+$/u.test(note) ? note.split(/\s+/) : [note];
    });
}

function structuredNotes(content, directory) {
    const notes = { top: [], middle: [], base: [], published: [] };
    let active;
    for (const line of content.split(/\r?\n/)) {
        const plain = stripMarkdown(line).trim().replace(/^#{1,6}\s+/, '');
        const [label, rest] = plain.split(/[:：]/, 2);
        const heading = label.replace(/^(.+?)\s+\1$/i, '$1').trim();
        const layer = Object.keys(layerLabels).find(key => layerLabels[key].test(heading))
            || (/^(?:notes|fragrance notes|香调列表)$/i.test(heading) ? 'published' : undefined);
        if (layer) {
            active = layer;
            if (rest) notes[layer].push(...splitNotes(rest, directory === 'nosetime.com'));
            continue;
        }
        if (!plain || !active) continue;

        const labels = [...line.matchAll(
            /!?\[([^\[\]]+)\]\(https?:\/\/(?:(?:www\.)?fragrantica\.com\/notes\/|fimgs\.net\/mdimg\/sastojci\/|media\.parfumo\.com\/notes[_\w]*\/)[^\s)]+\)/gi
        )].map(([, note]) => note);
        if (labels.length) {
            notes[active].push(...labels);
        } else if (/^\s*[-*+]\s+/.test(line)) {
            notes[active].push(...splitNotes(plain.replace(/^[-*+]\s+/, ''), directory === 'nosetime.com'));
        } else if (directory === 'nosetime.com' && /^[\p{Script=Han}、，\s]+$/u.test(plain) && plain.length <= 45) {
            notes[active].push(...splitNotes(plain, true));
            active = undefined;
        } else {
            active = undefined;
        }
    }
    return notes;
}

function readLayers(raw, directory) {
    const content = raw.slice(0, 75000).split(/^#{2,6}\s+(?:user\s+)?(?:reviews?|comments?|statements|香评|短评|评价)(?:\b|\s|$)/im, 1)[0];
    if (directory === 'fragrantica.com') {
        const text = stripMarkdown(content);
        const pyramid = /\btop notes? (?:are|is)\s+([^;.!?\r\n]{1,400});\s*(?:heart|middle) notes? (?:are|is)\s+([^;.!?\r\n]{1,400});\s*base notes? (?:are|is)\s+([^;.!?\r\n]{1,400})/i.exec(text);
        if (pyramid) {
            return { top: splitNotes(pyramid[1]), middle: splitNotes(pyramid[2]), base: splitNotes(pyramid[3]), published: [] };
        }
    }
    return structuredNotes(directory === 'nosetime.com'
        ? content.replace(/([^\r\n])\s+(?=(?:前调|中调|后调|尾调)[:：])/g, '$1\n')
        : content, directory);
}

export function combinationDirectoryProduct(item) {
    if (typeof item?.raw_content !== 'string' || typeof item.url !== 'string' ||
        item.url.length > 1500 || !URL.canParse(item.url)) return;
    const url = new URL(item.url);
    const directory = url.hostname.replace(/^www\./, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !['fragrantica.com', 'parfumo.com'].includes(directory) || !productPaths.get(directory).test(url.pathname)) return;

    const [brandPart, namePart] = url.pathname.split('/').filter(Boolean).slice(1);
    const label = part => decodeURIComponent(part).replace(/[-_]+/g, ' ').trim();
    try {
        const name = label(namePart.replace(/(?:-\d+)?\.html$/i, ''));
        const brand = label(brandPart);
        if (!brand || !name) return;
        url.search = '';
        url.hash = '';
        return { name, brand, url: url.href, notes: Object.values(readLayers(item.raw_content, directory)).flat() };
    } catch {
        return;
    }
}

function editorialProfile(item, url, request, brand) {
    if (url.hostname.replace(/^www\./, '') !== 'fragrantica.com' || !/^\/news\/[^/]+-\d+\.html$/i.test(url.pathname)) return;

    // Fragrantica review profiles explicitly identify the fragrance, brand,
    // strength and notes. General reviews and user comments don't qualify.
    const text = stripMarkdown(item.raw_content.slice(0, 24000));
    const profile = /^[ \t]*FRAGRANCE[ \t]*:[ \t]*([^\r\n]{1,120})([\s\S]{0,2200}?)(?=^[ \t]*NOTES[ \t]*:)[ \t]*NOTES[ \t]*:[ \t]*([^\r\n]{1,400})/im.exec(text);
    if (!profile || separateEdition(profile[1]).name !== request.name || /^[ \t]*FRAGRANCE[ \t]*:/im.test(profile[2])) return;
    const publishedBrand = /^[ \t]*BRAND[ \t]*:[ \t]*([^\r\n]{1,100})/im.exec(profile[2])?.[1];
    const strength = /^[ \t]*FRAGRANCE STRENGTH[ \t]*:[ \t]*([^\r\n]{1,60})/im.exec(profile[2])?.[1];
    if (!publishedBrand || normalize(publishedBrand) !== brand || !strength) return;
    const { edition } = separateEdition(strength);
    if (!edition || (request.edition && request.edition !== edition)) return;
    return { edition, notes: { top: [], middle: [], base: [], published: splitNotes(profile[3]) } };
}

function directoryProduct(item, request, brand) {
    if (typeof item?.title !== 'string' || typeof item.raw_content !== 'string' ||
        typeof item.url !== 'string' || item.url.length > 1500 || !URL.canParse(item.url)) return;
    const url = new URL(item.url);
    const directory = url.hostname.replace(/^www\./, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !productPaths.has(directory)) return;
    let profile;
    if (productPaths.get(directory).test(url.pathname)) {
        const edition = matchingProduct(item, request, brand, directory);
        if (edition) profile = { edition, notes: readLayers(item.raw_content, directory) };
    } else {
        profile = editorialProfile(item, url, request, brand);
    }
    if (!profile) return;
    url.search = '';
    url.hash = '';
    return { directory, url: url.href, ...profile };
}

function sourcedNotes(products, layer, minimumSources) {
    const notes = new Map();
    for (const product of products) {
        for (const label of product.notes[layer]) {
            const note = labelAliases.get(normalize(label)) || localizeScentName(label, 'en');
            if (!note || note.length > 32 || /[.!?<>:\[\]\n]/.test(note)) continue;
            const id = normalize(note);
            if (!id) continue;
            if (!notes.has(id)) notes.set(id, { note, sources: [] });
            const sources = notes.get(id).sources;
            if (!sources.some(source => source.directory === product.directory)) {
                sources.push({ directory: product.directory, url: product.url });
            }
        }
    }
    return [...notes.values()].filter(entry => entry.sources.length >= minimumSources).slice(0, layer === 'published' ? 16 : 8);
}

function sourcedLayers(products, minimumSources) {
    return Object.fromEntries(Object.keys(layerLabels).map(layer => [layer, sourcedNotes(products, layer, minimumSources)]));
}

function attachPublished(suggestion, products) {
    const alreadyLayered = new Set(Object.values(suggestion.notes).flat().map(entry => normalize(entry.note)));
    const published = sourcedNotes(products, 'published', 1).filter(entry => !alreadyLayered.has(normalize(entry.note)));
    if (published.length) suggestion.notes.published = published;
    return suggestion;
}

function hasLayers(product) {
    return Object.keys(layerLabels).some(layer => product.notes[layer].length);
}

function directoryProducts(lookup, results) {
    if (!lookup.brand || !Array.isArray(results)) return [];
    const brand = normalize(lookup.brand);
    const request = separateEdition(lookup.name);
    if (!brand || request.ambiguous) return [];
    request.name = productWithoutBrand(request.name, brand);
    if (request.name.length < 2) return [];
    return results.flatMap(item => {
        const product = directoryProduct(item, request, brand);
        return product && Object.values(product.notes).some(notes => notes.length) ? [product] : [];
    });
}

export function missingCommunityDomains(lookup, results) {
    const available = new Set(directoryProducts(lookup, results).map(product => product.directory));
    return available.size === 1 ? communityDomains.filter(domain => !available.has(domain)) : communityDomains;
}

export function communitySuggestions(lookup, results) {
    const editions = new Map();
    for (const product of directoryProducts(lookup, results)) {
        if (!editions.has(product.edition)) editions.set(product.edition, new Map());
        const sources = editions.get(product.edition);
        const previous = sources.get(product.directory);
        if (!previous || (!hasLayers(previous) && hasLayers(product))) sources.set(product.directory, product);
    }
    const matches = [];
    for (const [edition, sources] of editions) {
        if (sources.size < 2) continue;
        const products = [...sources.values()];
        const notes = sourcedLayers(products, 2);
        if (Object.values(notes).some(group => group.length)) matches.push(attachPublished({ edition, notes, confidence: 'medium' }, products));
    }
    if (matches.length === 1) return matches[0];
    if (editions.size !== 1) return;

    // Keep a single product's pyramid intact when directories disagree.
    const [edition, sources] = editions.entries().next().value;
    const products = [...sources.values()].sort((a, b) => Number(hasLayers(b)) - Number(hasLayers(a)));
    for (const source of products) {
        const notes = sourcedLayers([source], 1);
        const suggestion = attachPublished({ edition, notes, confidence: 'low' }, products);
        if (Object.values(notes).some(group => group.length)) return suggestion;
    }
}
