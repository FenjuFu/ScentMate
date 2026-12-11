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
        const note = piece.trim();
        return separateChinese && /^[\p{Script=Han}\s]+$/u.test(note) ? note.split(/\s+/) : [note];
    });
}

function structuredNotes(content, directory) {
    const notes = { top: [], middle: [], base: [] };
    let active;
    for (const line of content.split(/\r?\n/)) {
        const plain = stripMarkdown(line).trim().replace(/^#{1,6}\s+/, '');
        const [label, rest] = plain.split(/[:：]/, 2);
        const heading = label.replace(/^(.+?)\s+\1$/i, '$1').trim();
        const layer = Object.keys(layerLabels).find(key => layerLabels[key].test(heading));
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
            return { top: splitNotes(pyramid[1]), middle: splitNotes(pyramid[2]), base: splitNotes(pyramid[3]) };
        }
    }
    return structuredNotes(directory === 'nosetime.com'
        ? content.replace(/([^\r\n])\s+(?=(?:前调|中调|后调|尾调)[:：])/g, '$1\n')
        : content, directory);
}

function directoryProduct(item, request, brand) {
    if (typeof item?.title !== 'string' || typeof item.raw_content !== 'string' ||
        typeof item.url !== 'string' || item.url.length > 1500 || !URL.canParse(item.url)) return;
    const url = new URL(item.url);
    const directory = url.hostname.replace(/^www\./, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !productPaths.get(directory)?.test(url.pathname)) return;
    const edition = matchingProduct(item, request, brand, directory);
    if (!edition) return;
    url.search = '';
    url.hash = '';
    return { directory, url: url.href, edition, notes: readLayers(item.raw_content, directory) };
}

function sourcedLayers(products, minimumSources) {
    const layers = {};
    for (const layer of Object.keys(layerLabels)) {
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
        layers[layer] = [...notes.values()].filter(note => note.sources.length >= minimumSources).slice(0, 8);
    }
    return layers;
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
        if (!sources.has(product.directory)) sources.set(product.directory, product);
    }
    const matches = [];
    for (const [edition, sources] of editions) {
        if (sources.size < 2) continue;
        const notes = sourcedLayers([...sources.values()], 2);
        if (Object.values(notes).some(group => group.length)) matches.push({ edition, notes, confidence: 'medium' });
    }
    if (matches.length === 1) return matches[0];
    if (editions.size !== 1) return;

    // Keep a single product's pyramid intact when directories disagree.
    const [edition, sources] = editions.entries().next().value;
    for (const source of sources.values()) {
        const notes = sourcedLayers([source], 1);
        if (Object.values(notes).some(group => group.length)) return { edition, notes, confidence: 'low' };
    }
}
