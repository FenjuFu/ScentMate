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
