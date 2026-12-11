// Reference pages checked against the brand's published product name and notes.
// Serving these references also works when a brand rate-limits automated reads.
export const references = [
    { brand: 'Dior', name: "J'adore Eau de Parfum", brandAliases: ['迪奥'], aliases: ['真我', '真我香水', '真我 EDP', "J'adore"], notes: 'Classic Eau de Parfum: ylang-ylang, Damascus rose and jasmine.', notesZh: '按经典款真我 Eau de Parfum（EDP）识别：依兰、大马士革玫瑰和茉莉。', pyramid: { top: ['依兰'], middle: ['大马士革玫瑰'], base: ['茉莉'] }, pyramidSource: 'https://www.nordstrom.com/s/dior-jadore-eau-de-parfum/2837670', url: 'https://www.dior.com/en_us/beauty/products/j%E2%80%99adore-eau-de-parfum-C099800245.html' },
    { brand: 'Dior', name: "J'adore Eau de Toilette", brandAliases: ['迪奥'], aliases: ['真我淡香水', '真我 EDT'], notes: 'Blood orange, Grasse neroli and Damascus rose.', notesZh: '真我淡香水（EDT）：血橙、格拉斯橙花和大马士革玫瑰。', pyramid: { top: ['血橙'], middle: ['格拉斯橙花'], base: ['大马士革玫瑰'] }, url: 'https://www.dior.cn/zh_cn/beauty/products/Y0615246' },
    { brand: 'Chanel', name: 'Coco Mademoiselle Eau de Parfum', brandAliases: ['香奈儿'], aliases: ['Coco Mademoiselle', '可可小姐', '可可小姐 EDP'], notes: 'Orange opens the fragrance, followed by jasmine and May rose, then patchouli and vetiver.', notesZh: '前调为橙子，中调为茉莉和五月玫瑰，随后呈现广藿香与香根草。', pyramid: { top: ['橙子'], middle: ['茉莉', '五月玫瑰'], base: ['广藿香', '香根草'] }, url: 'https://www.chanel.com/us/fragrance/p/116420/coco-mademoiselle-eau-de-parfum-spray/' },
    { brand: 'Le Labo', name: 'Another 13 Eau de Parfum', brandAliases: ['lelabo'], aliases: ['Another 13', '别样13', '别样 13'], notes: 'Ambroxyde, jasmine and moss.', notesZh: '降龙涎香醚、茉莉和苔藓。', published: ['降龙涎香醚', '茉莉', '苔藓'], url: 'https://www.lelabofragrances.com/fr/another-13-463.html' },
    { brand: 'Le Labo', name: 'Thé Noir 29 Eau de Parfum', aliases: ['Thé Noir 29', '黑茶29', '黑茶 29'], notes: 'Bergamot, fig, bay leaves, cedarwood, vetiver and musk.', notesZh: '佛手柑、无花果、月桂叶、雪松、香根草和麝香。', published: ['佛手柑', '无花果', '月桂叶', '雪松', '香根草', '麝香'], url: 'https://www.lelabofragrances.com/th-noir-29-148.html' },
    { brand: 'Diptyque', name: 'Orphéon Eau de Parfum', aliases: ['Orphéon', '爵梦'], notes: 'Tonka bean, cedar and juniper berries.', notesZh: '零陵香豆、雪松和杜松子。', published: ['零陵香豆', '雪松', '杜松子'], url: 'https://diptyqueparis.com/en-eu/products/eau-de-parfum-orpheon-orphp75c?nosto_ref=nosto-page-category1' },
    { brand: 'Diptyque', name: 'Fleur de Peau Eau de Parfum', aliases: ['Fleur de Peau', '肌肤之花'], notes: 'Musk is at the heart of the fragrance.', notesZh: '香气以麝香为核心。', url: 'https://diptyqueparis.com/en-eu/products/eau-de-parfum-fleur-de-peau-fleurp75cv1?engraving=1' },
    { brand: 'Le Labo', name: 'Santal 33 Eau de Parfum', aliases: ['Santal 33', '檀香33', '檀香 33'], notes: 'Cardamom, iris, violet, sandalwood, cedarwood and musky notes.', notesZh: '小豆蔻、鸢尾、紫罗兰、檀香、雪松和麝香气息。', published: ['小豆蔻', '鸢尾', '紫罗兰', '檀香', '雪松', '麝香'], url: 'https://www.lelabofragrances.com/santal-33-147.html' },
    { brand: 'Diptyque', name: 'Tam Dao Eau de Parfum', notes: 'Sandalwood, cedar, cypress and coriander.', notesZh: '檀香、雪松、柏木和芫荽。', published: ['檀香', '雪松', '柏木', '芫荽'], url: 'https://diptyqueparis.com/en-eu/products/eau-de-parfum-tam-dao-tamdaop75cv1' },
    { brand: 'Chanel', name: 'Bleu de Chanel Eau de Parfum', notes: 'Aromatic woods, ambery and musky notes, cedar and sandalwood.', notesZh: '芳香木质调，带琥珀和麝香气息，以及雪松和檀香。', published: ['雪松', '檀香'], url: 'https://www.chanel.com/us/fragrance/p/107350/bleu-de-chanel-eau-de-parfum-spray/' },
    { brand: 'Parfums de Marly', name: 'Oajan Eau de Parfum', aliases: ['Oajan'],
        notes: 'Honey, cinnamon, osmanthus, amber, labdanum, benzoin, vanilla, tonka bean, patchouli and davan.',
        notesZh: '蜂蜜、肉桂、桂花、琥珀、劳丹脂、安息香、香草、零陵香豆、广藿香与达瓦纳。',
        pyramid: { top: ['蜂蜜', '肉桂', '桂花'], middle: ['琥珀', '劳丹脂', '安息香'], base: ['香草', '零陵香豆', '广藿香', '达瓦纳'] },
        url: 'https://us.parfums-de-marly.com/collections/all-fragrances/products/oajan' },
    { brand: 'Prada', name: 'Paradoxe Eau de Parfum', aliases: ['Paradoxe', '悖论'], notes: 'Neroli, amber accord and white musk.', notesZh: '橙花、琥珀香调和白麝香。', pyramid: { top: ['橙花'], middle: ['琥珀'], base: ['白麝香'] }, url: 'https://jp.pradabeauty.com/fragrance/women-s-fragrance/paradoxe-eau-de-parfum/3614273760652.html' },
    {
        brand: 'Santa Maria Novella', name: "L’Iris Eau de Parfum",
        brandAliases: ['SMN', 'Santa Maria Novella Firenze', '圣塔玛利亚诺维拉', '圣玛利亚诺维拉'],
        aliases: ["L’Iris", '鸢尾', '鸢尾香水'],
        notes: 'Galbanum, Timur pepper, neroli, geranium, magnolia champaca, jasmine sambac, Florentine iris, musk and ambergris.',
        notesZh: '格蓬香脂、蒂穆尔花椒、奈若利橙花、天竺葵、黄玉兰、小花茉莉、佛罗伦萨鸢尾、麝香和龙涎香。',
        pyramid: {
            top: ['格蓬香脂', '蒂穆尔花椒', '奈若利橙花'],
            middle: ['天竺葵', '黄玉兰', '小花茉莉'],
            base: ['佛罗伦萨鸢尾', '麝香', '龙涎香']
        },
        url: 'https://eu.smnovella.com/products/edpliris'
    },
    {
        brand: 'Fueguia 1833', name: 'Pampa Seca',
        brandAliases: ['Fueguia'],
        notes: 'The brand lists a perfume accord and melody with Pampas grass, algarrobo negro, galbanum, cedar, cypress and lavender.',
        notesZh: '品牌以主和弦及旋律描述香气，列出了潘帕斯草、黑角豆木、格蓬香脂、雪松、柏树和薰衣草。',
        published: ['潘帕斯草', '黑角豆木', '格蓬香脂', '雪松', '柏木', '薰衣草'],
        url: 'https://www.fueguia.eu/products/pampaseca'
    }
];

const stores = new Map([
    ...references.map(ref => [new URL(ref.url).hostname, ref.brand]),
    ['www.prada.com', 'Prada'], ['www.pradabeauty.com', 'Prada'],
    ['www.diptyqueparis.com', 'Diptyque'], ['www.dior.com', 'Dior'],
    ['www.hermes.com', 'Hermès'], ['www.guerlain.com', 'Guerlain'],
    ['www.jomalone.com', 'Jo Malone London'], ['www.byredo.com', 'Byredo']
]);

export function normalize(value) {
    return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
        .replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function productLabel(value) {
    return normalize(value).replace(/\bedp\b/g, 'eau de parfum').replace(/\bedt\b/g, 'eau de toilette')
        .replace(/\bedc\b/g, 'eau de cologne');
}

const additionalAliases = {
    Diptyque: ['蒂普提克', '蒂普提克香氛'],
    Prada: ['普拉达'],
    'Hermès': ['爱马仕'],
    Guerlain: ['娇兰'],
    'Yves Saint Laurent': ['YSL', '圣罗兰'],
    'Jo Malone London': ['Jo Malone', '祖玛珑'],
    'D.S. & Durga': ['DS & Durga', 'DS and Durga', 'DS Durga']
};

function ingredientBrandLabels(brand) {
    const aliases = references.find(ref => ref.brand === brand && ref.brandAliases)?.brandAliases || [];
    return [brand, ...aliases, ...(additionalAliases[brand] || [])].map(normalize);
}

export function ingredientReference(brand, name) {
    if (typeof name !== 'string' || typeof brand !== 'string') return;
    const label = productLabel(name);
    const brandLabel = normalize(brand);
    const matches = references.filter(ref => {
        const brands = ingredientBrandLabels(ref.brand);
        if (brandLabel && !brands.includes(brandLabel)) return false;
        const names = [ref.name, ...(ref.aliases || [])].map(productLabel);
        return names.includes(label) || brands.some(b => label.startsWith(b + ' ') && names.includes(label.slice(b.length + 1)));
    });
    if (matches.length === 1) return matches[0];
}

const ingredientStores = new Map([
    ...stores,
    ['www.chanel.cn', 'Chanel'], ['www.lelabofragrances.cn', 'Le Labo'],
    ['us.smnovella.com', 'Santa Maria Novella'], ['www.smnovella.com', 'Santa Maria Novella'],
    ['shop.fueguia.com.ar', 'Fueguia 1833'], ['fueguia.jp', 'Fueguia 1833'],
    ['www.tomfordbeauty.com', 'Tom Ford'], ['www.yslbeautyus.com', 'Yves Saint Laurent'],
    ['www.aesop.com', 'Aesop'], ['www.maisonfranciskurkdjian.com', 'Maison Francis Kurkdjian'],
    ['www.fredericmalle.com', 'Frédéric Malle'], ['www.dsanddurga.com', 'D.S. & Durga'],
    ['www.creedfragrances.co.uk', 'Creed'], ['www.lancome-usa.com', 'Lancôme'],
    ['www.bykilian.com', 'Kilian Paris'], ['www.penhaligons.com', 'Penhaligon’s']
]);

export function ingredientSourceBrand(host) {
    return ingredientStores.get(host) || ingredientStores.get('www.' + host);
}

export function matchesIngredientBrand(value, brand) {
    return ingredientBrandLabels(brand).includes(normalize(value));
}

export function ingredientProductLabel(value, brand) {
    const label = productLabel(value);
    const prefix = ingredientBrandLabels(brand).find(b => label.startsWith(b + ' '));
    return prefix ? label.slice(prefix.length + 1) : label;
}

export function ingredientSourceHosts(brand) {
    return [...ingredientStores].filter(([, name]) => matchesIngredientBrand(brand, name)).map(([host]) => host);
}

async function checkCandidate(item) {
    if (!item || typeof item.name !== 'string' || typeof item.brand !== 'string') return;
    const known = references.find(ref => normalize(ref.brand) === normalize(item.brand) && normalize(ref.name) === normalize(item.name));
    if (known) return known;
    if (!URL.canParse(item.url)) return;
    const url = new URL(item.url);
    const brand = stores.get(url.hostname);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !brand || normalize(brand) !== normalize(item.brand)) return;
    if (item.name.length < 4 || item.name.length > 120 || url.href.length > 1500) return;
    const name = normalize(item.name);
    const concentration = /\b(?:eau de (?:parfum|toilette|cologne)|extrait(?: de parfum)?|parfum)\b/i;
    if (!concentration.test(name) || name.replace(concentration, '').trim().length < 2) return;
    const page = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(6500), headers: { Accept: 'text/html' } });
    if (!page.ok || !page.headers.get('content-type')?.includes('text/html')) return;
    const reader = page.body.getReader();
    const decoder = new TextDecoder();
    let html = '';
    try {
        while (html.length < 256000 && !/<\/head>/i.test(html)) {
            const { value, done } = await reader.read();
            if (done) break;
            html += decoder.decode(value, { stream: true });
        }
    } finally { await reader.cancel(); }
    const title = html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1] || '';
    if (!(' ' + normalize(title) + ' ').includes(' ' + name + ' ')) return;
    if (/gift set|discovery set|body lotion|hair mist|shower gel|after shave|candle/i.test(title)) return;
    return { brand, name: title.trim(), notes: '', url: url.href };
}

export async function verifiedProducts(content) {
    let items;
    try { items = JSON.parse(content.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, '')); } catch { return []; }
    if (!Array.isArray(items)) return [];
    const checked = await Promise.allSettled(items.slice(0, 4).map(checkCandidate));
    const unique = new Map();
    for (const result of checked) {
        if (result.status === 'fulfilled' && result.value) unique.set(result.value.url, result.value);
    }
    return [...unique.values()];
}
