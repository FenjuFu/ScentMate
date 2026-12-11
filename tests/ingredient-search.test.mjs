import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/ai.js';
import { lookupIngredient } from '../lib/ingredient-search.js';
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
});
