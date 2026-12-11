import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/ai.js';
import { lookupIngredient } from '../lib/ingredient-search.js';
import { communitySuggestions } from '../lib/community-notes.js';
import { lookupPerfumeNotes } from '../js/ai-service.js';

const brand = 'Guerlain';
const candidate = {
    name: 'Shalimar Eau de Parfum',
    source_url: 'https://www.guerlain.com/example-product',
    top: { quote: 'Top notes: Bergamot', notes: [{ original: 'Bergamot', name: '佛手柑' }] },
    base: { quote: 'Base notes: Vanilla', notes: [{ original: 'Vanilla', name: '香草' }] }
};
const search = { baseURL: 'https://api.openai.com/v1', apiKey: 'test', model: 'gpt-5-search-api' };
const spark = { baseURL: 'https://spark.example/v1', apiKey: 'test', model: 'spark-x2.6-4b' };
const upstream = content => Response.json({ choices: [{ message: { content: JSON.stringify(content) } }] });
const page = (title, content) => new Response(`<title>${title} | Guerlain</title>${content}`, {
    headers: { 'Content-Type': 'text/html; charset=UTF-8' }
});
const unpack = data => JSON.parse(data.choices[0].message.content);

test('the app lookup returns bilingual reference data without contacting a search provider', async (t) => {
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
        let status;
        let output;
        await handler({ method: 'POST', body: options.body }, {
            status(code) { status = code; return this; },
            json(data) { output = data; }
        });
        return Response.json(output, { status });
    });
    const iris = await lookupPerfumeNotes('鸢尾', '圣塔玛利亚诺维拉', 'zh');
    assert.deepEqual(iris.top, ['格蓬香脂', '蒂穆尔花椒', '奈若利橙花']);
    assert.equal(iris.middle.length + iris.base.length, 6);
    const pampa = await lookupPerfumeNotes('Pampa Seca', 'Fueguia 1833', 'en');
    assert.equal(pampa.top.length + pampa.middle.length + pampa.base.length, 0);
    assert.equal(pampa.published.length, 6);
    assert.match(pampa.citations[0], /fueguia\.eu/);
    const another = await lookupPerfumeNotes('Another 13', 'Le Labo', 'en');
    assert.equal(another.published.length, 3);
});

test('a non-catalog lookup uses the search provider and verifies each layer on the exact product page', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        calls.push(String(url));
        if (String(url).startsWith(search.baseURL)) {
            assert.deepEqual(JSON.parse(options.body).web_search_options, {});
            return upstream(candidate);
        }
        assert.equal(options.redirect, 'error');
        return page(candidate.name, '<p>Top notes: <span>Bergamot</span></p><p>Labdanum and vanilla.</p>');
    });
    const data = await lookupIngredient({ brand, name: 'Shalimar EDP' }, { search, spark });
    assert.deepEqual(unpack(data).top, ['佛手柑']);
    assert.deepEqual(unpack(data).base, []);
    assert.deepEqual(data.citations, [candidate.source_url]);
    assert.deepEqual(calls, [search.baseURL + '/chat/completions', candidate.source_url]);
});

test('a rate-limited search provider falls back to Spark and unordered notes stay unlayered', async (t) => {
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        if (String(url).startsWith(search.baseURL)) return new Response('', { status: 429 });
        if (String(url).startsWith(spark.baseURL)) {
            const [tool] = JSON.parse(options.body).tools;
            assert.equal(tool.type, 'web_search');
            return upstream({
                ...candidate,
                published: {
                    quote: 'With amber and vanilla.',
                    notes: [{ original: 'vanilla', name: '香草' }]
                }
            });
        }
        return page(candidate.name, '<p>With amber and vanilla.</p>');
    });
    const data = await lookupIngredient({ brand, name: 'Shalimar' }, { search, spark });
    assert.deepEqual(unpack(data).published, ['香草']);
    assert.deepEqual(unpack(data).top, []);
    assert.deepEqual(unpack(data).base, []);
});

test('a different edition or unsupported source cannot populate the form', async (t) => {
    let pageReads = 0;
    t.mock.method(globalThis, 'fetch', async url => {
        if (String(url).startsWith(search.baseURL)) return upstream(candidate);
        if (String(url).startsWith(spark.baseURL)) return upstream({ ...candidate, source_url: 'https://shop.example/shali' });
        pageReads++;
        return page('Shalimar Eau de Parfum Intense', '<p>Top notes: Bergamot</p>');
    });
    const data = await lookupIngredient({ brand, name: 'Shalimar EDP' }, { search, spark });
    assert.equal(pageReads, 1);
    assert.equal(unpack(data).confidence, 'low');
    assert.deepEqual(data.citations, []);
    const edt = await lookupIngredient({ brand, name: 'Shalimar EDT' }, { search, spark });
    assert.equal(pageReads, 1);
    assert.equal(unpack(edt).confidence, 'low');
});

test('storefront lookup reads the selected product’s notes live and preserves concentration', async (t) => {
    const origin = 'https://eu.smnovella.com';
    const handle = '/products/edctab';
    const top = ['Bergamot', 'Tuscan Tobacco Leaves'];
    const middle = ['Leather', 'Amber', 'Birchwood'];
    const base = ['Cedarwood', 'Guaiacum', 'Sandalwood', 'Musk', 'Vanilla'];
    const content = {
        id: 1234, url: handle,
        metafields: { custom: { new_notes_top: top, new_notes_middle: middle, new_notes_base: base } }
    };
    t.mock.method(globalThis, 'fetch', async target => {
        const url = new URL(target);
        if (url.hostname === 'us.smnovella.com') return new Response(null, { status: 429 });
        assert.equal(url.origin, origin);
        if (url.pathname === '/search/suggest.json') {
            assert.equal(url.searchParams.get('q'), 'Tabacco Toscano');
            return Response.json({ resources: { results: { products: [
                { id: 1925, title: 'Tabacco Toscano Diffuser', type: 'Home Care', url: '/products/diffuser' },
                { id: 1234, title: 'Tabacco Toscano', type: 'Fragrances', url: handle + '?_pos=2' }
            ] } } });
        }
        assert.equal(url.pathname, handle);
        assert.equal(url.search, '');
        return page('Tabacco Toscano: Eau de Cologne - Santa Maria Novella',
            `<script type="application/json" id="stape-product-data">${JSON.stringify(content)}</script>`);
    });
    const verified = await lookupIngredient({ name: 'Tabacco Toscano EDC', brand: 'SMN' }, {});
    assert.deepEqual(unpack(verified), {
        confidence: 'high', top, middle, base, published: [], brand_canonical: 'Santa Maria Novella',
        name_canonical: 'Tabacco Toscano Eau de Cologne'
    });
    assert.deepEqual(verified.citations, [origin + handle]);
    const different = await lookupIngredient({ name: 'Tabacco Toscano EDP', brand: 'SMN' }, {});
    assert.equal(unpack(different).confidence, 'low');
    assert.deepEqual(different.citations, []);
});

test('Tavily searches external sources while keeping retailer and media links separate from official notes', async (t) => {
    const official = 'https://www.guerlain.com/example-product';
    const editorial = 'https://cafleurebon.com/shalimar/';
    const retailer = 'https://www.harrods.com/shalimar/';
    t.mock.method(globalThis, 'fetch', async (target, options) => {
        const url = String(target);
        if (url === official) return new Response(null, { status: 403 });
        assert.equal(url, 'https://api.tavily.com/search');
        const request = JSON.parse(options.body);
        assert.equal(request.include_raw_content, 'markdown');
        assert.ok(request.include_domains.includes('www.guerlain.com'));
        assert.ok(request.include_domains.includes('cafleurebon.com'));
        return Response.json({ results: [
            { url: official, title: 'Shalimar Eau de Parfum | Guerlain', raw_content: '## Top notes\n\n- Bergamot\n\n## Heart notes\n- Iris\n' },
            { url: editorial, title: 'Guerlain Shalimar review', raw_content: 'Base notes\n- Chocolate\n' },
            { url: retailer, title: 'Guerlain Shalimar Eau de Parfum 100ml' },
            { url: 'https://fake.example/', title: 'Guerlain Shalimar', raw_content: 'Base notes\n- Musk\n' }
        ] });
    });
    const data = await lookupIngredient({ name: 'Shalimar', brand: 'Guerlain' }, { tavilyKey: 'test' });
    assert.deepEqual(data.citations, [official]);
    assert.deepEqual(data.references, [{ url: editorial, category: 'editorial' }, { url: retailer, category: 'retailer' }]);
    assert.deepEqual(unpack(data).top, ['Bergamot']);
    assert.deepEqual(unpack(data).middle, ['Iris']);
    assert.deepEqual(unpack(data).base, []);
});

test('the current product sitemap recovers from a rate-limited storefront', async (t) => {
    const origin = 'https://www.dsanddurga.com';
    const endpoint = origin + '/sitemap_products_1.xml';
    const productURL = origin + '/products/debaser';
    const reads = [];
    t.mock.method(globalThis, 'fetch', async target => {
        const url = String(target);
        if (url.startsWith(origin + '/search/suggest.json?')) return new Response(null, { status: 429 });
        if (url === origin + '/sitemap.xml') return new Response(`<sitemap><loc>${endpoint}</loc></sitemap>`);
        if (url === endpoint) return new Response(
            `<url><loc>${productURL}-perfume-oil</loc><image:title>Debaser</image:title></url>
             <url><loc>${productURL}</loc><image:title>Debaser</image:title></url>`
        );
        reads.push(url);
        if (url === productURL + '-perfume-oil') return page('Debaser | Perfume Oil', '<h3>Top Notes</h3><ul><li>Orange</li></ul>');
        assert.equal(url, productURL);
        return page('Debaser | Eau de Parfum', '<h3>Top Notes</h3><ul><li>Bergamot</li></ul>');
    });
    const data = await lookupIngredient({ name: 'Debaser', brand: 'DS & Durga' }, {});
    assert.deepEqual(reads, [productURL + '-perfume-oil', productURL]);
    assert.deepEqual(data.citations, [productURL]);
    assert.deepEqual(unpack(data).top, ['Bergamot']);
});

test('secondary links can be shown without turning their review notes into editable layers', async (t) => {
    const url = 'https://www.fragrantica.com/perfume/test';
    t.mock.method(globalThis, 'fetch', async target => {
        assert.equal(String(target), 'https://api.tavily.com/search');
        return Response.json({ results: [{ url, title: 'Guerlain Shalimar', raw_content: 'Top notes\n- Bergamot\n' }] });
    });
    const data = await lookupIngredient({ name: 'Shalimar', brand: 'Guerlain' }, { tavilyKey: 'test' });
    assert.deepEqual(unpack(data).top, []);
    assert.deepEqual(data.citations, []);
    assert.deepEqual(data.references, [{ url, category: 'directory' }]);
    assert.equal(data.community, undefined);
});

const fragrantica = {
    url: 'https://www.fragrantica.com/perfume/Guerlain/Shalimar-Eau-de-Parfum-53.html',
    title: 'Shalimar Eau de Parfum Guerlain perfume - a fragrance for women 1990',
    raw_content: '# Shalimar Eau de Parfum Guerlain\nTop notes are Citruses, Bergamot and Lemon; middle notes are Iris, Jasmine and Rose; base notes are Vanilla, Sandalwood and Tonka Bean.'
};
const parfumo = {
    url: 'https://www.parfumo.com/Perfumes/Guerlain/Shalimar',
    title: 'Shalimar by Guerlain (Eau de Parfum) » Reviews & Perfume Facts',
    raw_content: '## Fragrance Notes\n![Top Notes](https://media.parfumo.com/top.svg) Top Notes\n[![Bergamot](https://media.parfumo.com/notes_png/bergamot.png)](https://media.parfumo.com/notes_png/bergamot.png)Bergamot\nHeart Notes\n- Iris\n- Rose\nBase Notes\n- Vanilla\n- Tonka bean\n\n## Reviews\nTop Notes\n- Lemon'
};
const nosetime = {
    url: 'https://www.nosetime.com/xiangshui/123456-shalimar-edp.html',
    title: '娇兰 一千零一夜（淡香精） Guerlain Shalimar Eau de Parfum, 1990 | 香水时代',
    raw_content: '## 香调\n前调：佛手柑、柠檬\n中调：鸢尾、玫瑰\n后调：香草、零陵香豆'
};

test('community suggestions require agreement on each note in the same layer and edition', () => {
    const lookup = { name: 'Shalimar EDP', brand };
    const two = communitySuggestions(lookup, [fragrantica, parfumo]);
    assert.equal(two.edition, 'Eau de Parfum');
    assert.equal(two.confidence, 'medium');
    assert.deepEqual(two.notes.top.map(x => x.note), ['Bergamot']);
    assert.deepEqual(two.notes.middle.map(x => x.note), ['Iris', 'Rose']);
    assert.deepEqual(two.notes.base.map(x => x.note), ['Vanilla', 'Tonka Bean']);
    assert.deepEqual(two.notes.top[0].sources.map(x => x.directory), ['fragrantica.com', 'parfumo.com']);
    const three = communitySuggestions(lookup, [fragrantica, parfumo, nosetime]);
    assert.equal(three.notes.top[0].sources.length, 3);
    assert.deepEqual(three.notes.top[1], {
        note: 'Lemon',
        sources: [{ directory: 'fragrantica.com', url: fragrantica.url }, { directory: 'nosetime.com', url: nosetime.url }]
    });
});

test('linked Fragrantica note labels corroborate inline Parfumo note images', () => {
    const lookup = { name: 'Libre EDT', brand: 'Yves Saint Laurent' };
    const linked = {
        title: 'Libre Eau de Toilette Yves Saint Laurent perfume - a fragrance for women 2021',
        url: 'https://www.fragrantica.com/perfume/Yves-Saint-Laurent/Libre-Eau-de-Toilette-65936.html',
        raw_content: [
            '#### Top Notes', '', '[Bergamot](https://www.fragrantica.com/notes/Bergamot-75.html)',
            '', '![Bergamot](https://fimgs.net/mdimg/sastojci/t.75.jpg)',
            '#### Middle Notes', '', '[Jasmine Tea](https://www.fragrantica.com/notes/Jasmine-Tea-285.html)',
            '#### Base Notes', '', '[Musk](https://www.fragrantica.com/notes/Musk-4.html)'
        ].join('\n')
    };
    const images = {
        title: 'Libre by Yves Saint Laurent (Eau de Toilette) » Reviews',
        url: 'https://www.parfumo.com/Perfumes/Yves_Saint_Laurent/libre-eau-de-toilette',
        raw_content: [
            '## Fragrance Pyramid', '![Top Notes](https://www.parfumo.com/assets/images/pyramid_top.svg) Top Notes',
            '![Bergamot](https://media.parfumo.com/notes_png/b.png?width=44)Bergamot',
            '![Heart Notes](https://www.parfumo.com/assets/images/pyramid_heart.svg) Heart Notes',
            '![Jasmine tea](https://media.parfumo.com/notes_png/j.png?width=44)Jasmine tea',
            '![Base Notes](https://www.parfumo.com/assets/images/pyramid_base.svg) Base Notes',
            '![Musk](https://media.parfumo.com/notes_png/m.png?width=44)Musk'
        ].join('\n')
    };
    const consensus = communitySuggestions(lookup, [linked, images]);
    assert.equal(consensus.edition, 'Eau de Toilette');
    assert.deepEqual(Object.values(consensus.notes).map(group => group.map(note => note.note)),
        [['Bergamot'], ['Jasmine Tea'], ['Musk']]);
    assert.equal(consensus.notes.top[0].sources.length, 2);
});

test('repeated pages, other editions, unordered lists and review pages cannot corroborate notes', () => {
    const lookup = { name: 'Shalimar EDP', brand };
    for (const alternate of [
        { ...fragrantica, url: fragrantica.url + '?copy=true' },
        { ...parfumo, title: 'Shalimar by Guerlain (Eau de Toilette) » Reviews' },
        { ...parfumo, title: 'Shalimar Intense by Guerlain (Eau de Parfum) » Reviews' },
        { ...parfumo, title: 'Shalimar by Guerlain » Reviews' },
        { ...parfumo, url: 'https://www.parfumo.com/Reviews/Shalimar' },
        { ...parfumo, raw_content: '## Fragrance Notes\n- Bergamot\n- Rose\n- Vanilla' },
        { ...parfumo, raw_content: '## Reviews\nTop Notes\n- Bergamot\nHeart Notes\n- Rose' },
        { ...parfumo, raw_content: '## Fragrance Notes\nBase Notes\n- Bergamot\nTop Notes\n- Rose' }
    ]) {
        const suggestions = communitySuggestions(lookup, [fragrantica, alternate]);
        assert.equal(suggestions.confidence, 'low');
        assert.deepEqual(suggestions.notes.top.map(note => note.note), ['Citrus', 'Bergamot', 'Lemon']);
        for (const note of Object.values(suggestions.notes).flat()) {
            assert.deepEqual(note.sources, [{ directory: 'fragrantica.com', url: fragrantica.url }]);
        }
    }
});

test('an unspecified edition prompts for clarification when multiple editions independently agree', () => {
    const edt = [fragrantica, parfumo].map(source => ({
        ...source,
        title: source.title.replace('Eau de Parfum', 'Eau de Toilette'),
        url: source.url.replace(/(\.html)?$/, '-edt$1')
    }));
    assert.equal(communitySuggestions({ name: 'Shalimar', brand }, [fragrantica, parfumo, ...edt]), undefined);
    assert.equal(communitySuggestions({ name: 'Shalimar EDP', brand }, [fragrantica, parfumo, ...edt]).edition, 'Eau de Parfum');
});

test('official evidence takes priority and community search uses at most one extra basic query', async (t) => {
    const calls = [];
    let hasOfficial = false;
    t.mock.method(globalThis, 'fetch', async (target, options) => {
        const url = String(target);
        if (url.startsWith(spark.baseURL)) return upstream(hasOfficial ? candidate : {});
        if (url === candidate.source_url) return page(candidate.name, '<p>Top notes: <span>Bergamot</span></p>');
        assert.equal(url, 'https://api.tavily.com/search');
        const request = JSON.parse(options.body);
        assert.equal(request.search_depth, 'basic');
        assert.equal(request.auto_parameters, false);
        calls.push(request.include_domains);
        return Response.json({ results: request.max_results === 14 ? [parfumo] : [fragrantica] });
    });
    let data = await lookupIngredient({ name: 'Shalimar EDP', brand }, { tavilyKey: 'test', spark });
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1], ['nosetime.com', 'parfumo.com']);
    assert.deepEqual(data.community.notes.top.map(x => x.note), ['Bergamot']);
    assert.deepEqual(unpack(data).top, []);
    assert.deepEqual(data.citations, []);
    hasOfficial = true;
    calls.length = 0;
    data = await lookupIngredient({ name: 'Shalimar EDP', brand }, { tavilyKey: 'test', spark });
    assert.equal(calls.length, 1);
    assert.equal(data.community, undefined);
    assert.deepEqual(unpack(data).top, ['佛手柑']);
});

test('Libre Eau de Toilette with YSL shows a single-source suggestion when a second directory cannot corroborate it', async (t) => {
    const url = 'https://www.fragrantica.com/perfume/Yves-Saint-Laurent/Libre-Eau-de-Toilette-65936.html';
    const libreEdt = {
        url,
        title: 'Libre Eau de Toilette Yves Saint Laurent perfume - a fragrance for women 2021',
        raw_content: 'Top Notes\n- Bergamot\nMiddle Notes\n- Jasmine Tea\nBase Notes\n- Musk'
    };
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (target, options) => {
        if (target === '/api/ai') {
            return Response.json(await lookupIngredient(JSON.parse(options.body), { tavilyKey: 'test' }));
        }
        assert.equal(String(target), 'https://api.tavily.com/search');
        const request = JSON.parse(options.body);
        assert.match(request.query, /^Yves Saint Laurent Libre Eau de Toilette/);
        assert.equal(request.search_depth, 'basic');
        calls.push(request);
        return Response.json({ results: request.max_results === 14
            ? [{
                ...libreEdt,
                url: 'https://www.parfumo.com/Perfumes/Yves_Saint_Laurent/libre-eau-de-parfum',
                title: 'Libre by Yves Saint Laurent (Eau de Parfum) » Reviews',
                raw_content: 'Top Notes\n- Lavender'
            }]
            : [libreEdt] });
    });
    const data = await lookupPerfumeNotes('Libre Eau de Toilette', 'YSL');
    assert.equal(calls.length, 2);
    assert.equal(data.confidence, 'low');
    assert.deepEqual(data.top, []);
    assert.deepEqual(data.community, {
        edition: 'Eau de Toilette',
        notes: {
            top: [{ note: '佛手柑', sources: [url] }],
            middle: [{ note: 'Jasmine Tea', sources: [url] }],
            base: [{ note: '麝香', sources: [url] }]
        }
    });
});

const cherguiReview = {
    title: 'Fragrance Review: Serge Lutens, Chergui (2005) ~ Fragrance Reviews',
    url: 'https://www.fragrantica.com/news/Fragrance-Review-Serge-Lutens-Chergui-2005-10446.html',
    raw_content: [
        'Summary: A review of Chergui.',
        '**FRAGRANCE:** [Chergui](https://www.fragrantica.com/perfume/Serge-Lutens/Chergui-2762.html)',
        '**BRAND:** Serge Lutens',
        '**FRAGRANCE STRENGTH:** Eau de Parfum',
        '**NOTES:** Tobacco leaf, honey, iris, sandalwood, amber, musk, incense, rose and hay.',
        "**DESIGNER'S DESCRIPTION:** A fire fanned by the wind."
    ].join('\n\n')
};

test('a named and concentration-matched Chergui profile returns the complete sourced list without levels', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (target, options) => {
        if (target === '/api/ai') {
            return Response.json(await lookupIngredient(JSON.parse(options.body), { tavilyKey: 'test' }));
        }
        assert.equal(String(target), 'https://api.tavily.com/search');
        const request = JSON.parse(options.body);
        calls.push(request.search_depth);
        return Response.json({ results: request.max_results === 14 ? [] : [cherguiReview] });
    });
    const result = await lookupPerfumeNotes('chergui', 'Serge Lutens');
    assert.deepEqual(calls, ['basic', 'basic']);
    assert.equal(result.community.edition, 'Eau de Parfum');
    assert.deepEqual(result.community.notes.top, []);
    assert.deepEqual(result.community.notes.middle, []);
    assert.deepEqual(result.community.notes.base, []);
    assert.deepEqual(result.community.notes.published, ['烟叶', '蜂蜜', '鸢尾', '檀香', '琥珀', '麝香', '焚香', '玫瑰', '干草']
        .map(note => ({ note, sources: [cherguiReview.url] })));
});

test('an editorial profile cannot fill notes for a different identity or from general prose', () => {
    const lookup = { name: 'Chergui EDP', brand: 'Serge Lutens' };
    for (const wrongSource of [
        { ...cherguiReview, raw_content: cherguiReview.raw_content.replace('Eau de Parfum', 'Eau de Toilette') },
        { ...cherguiReview, raw_content: cherguiReview.raw_content.replace('**BRAND:** Serge Lutens', '**BRAND:** Another Brand') },
        { ...cherguiReview, raw_content: 'I smell honey, iris and sandalwood in Chergui by Serge Lutens.' }
    ]) assert.equal(communitySuggestions(lookup, [wrongSource]), undefined);
});
