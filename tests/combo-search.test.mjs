import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/ai.js';
import { TRANSLATIONS } from '../js/data.js';
import { ScentVisualization } from '../js/viz.js';

function mockCombinationModal(t) {
    const elements = new Map([
        ['combo-modal', { classList: new Set() }],
        ['combo-local-results', {}],
        ['combo-source-results', {}],
        ['combo-modal-subtitle', {}]
    ]);
    const originalDocument = globalThis.document;
    globalThis.document = { getElementById: id => elements.get(id) };
    t.after(() => {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
    });
    const modal = elements.get('combo-modal');
    modal.classList.remove = modal.classList.delete;
    const viz = Object.assign(Object.create(ScentVisualization.prototype), {
        selectedNotes: new Set(['安息香', '劳丹脂']),
        app: {
            state: { currentLang: 'zh' },
            getTranslation: () => TRANSLATIONS.zh,
            escapeHtml: value => value,
            getActiveCardPerfumes: () => [
                { name: 'Chocolate & Salt', brand: 'MUCHA', notes: { base: ['安息香'], unlayered: ['Labdanum'] } },
                { name: 'Only benzoin', notes: { base: ['Benzoin'] } }
            ]
        },
        updateSelectionBar() {}
    });
    return { viz, local: elements.get('combo-local-results'), suggestions: elements.get('combo-source-results') };
}

test('combination search shows exact collection matches while published fragrance notes load', async (t) => {
    const { viz, local, suggestions } = mockCombinationModal(t);
    let respond;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, '/api/ai');
        const { noteCombination, notes } = JSON.parse(options.body);
        assert.equal(noteCombination, true);
        assert.deepEqual(notes, ['安息香', '劳丹脂']);
        assert.ok(options.signal instanceof AbortSignal);
        return new Promise(resolve => { respond = resolve; });
    });

    const search = viz.runComboSearch();
    assert.match(local.innerHTML, /Chocolate & Salt/);
    assert.doesNotMatch(local.innerHTML, /Only benzoin/);
    assert.match(suggestions.innerHTML, /正在查询/);
    respond(Response.json({ results: [
        { name: 'Chocolate & Salt', brand: 'mucha', url: 'https://example.com/chocolate' },
        { name: 'Oajan', brand: 'Parfums de Marly', url: 'https://example.com/oajan' },
        { name: 'No usable source', brand: 'Another brand' }
    ] }));
    await search;

    assert.match(suggestions.innerHTML, /Oajan/);
    assert.match(suggestions.innerHTML, /https:\/\/example.com\/oajan/);
    assert.doesNotMatch(suggestions.innerHTML, /No usable source/);
    assert.doesNotMatch(suggestions.innerHTML, /Chocolate & Salt/);
    assert.match(local.innerHTML, /Chocolate & Salt/);
    assert.equal(viz.comboRequest, null);
});

test('combination timeout leaves local matches and allows retrying', async (t) => {
    const { viz, local, suggestions } = mockCombinationModal(t);
    t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 504 }));
    await viz.runComboSearch();

    assert.match(suggestions.innerHTML, /搜索超时/);
    assert.match(suggestions.innerHTML, /data-combo-retry/);
    assert.match(local.innerHTML, /Chocolate & Salt/);
    assert.equal(viz.comboRequest, null);
});

test('verified Oajan notes satisfy the combination without calling a provider', async (t) => {
    t.mock.method(globalThis, 'fetch', () => assert.fail('Published catalog match should be served directly'));
    const response = {
        status(code) { this.code = code; return this; },
        json(value) { return value; }
    };
    const body = { noteCombination: true, notes: ['安息香', 'Labdanum'] };
    const { results } = await handler({ method: 'POST', body }, response);
    assert.equal(response.code, 200);
    assert.deepEqual(results, [{
        name: 'Oajan Eau de Parfum',
        brand: 'Parfums de Marly',
        url: 'https://us.parfums-de-marly.com/collections/all-fragrances/products/oajan'
    }]);
});

test('directory lookup only returns product pages listing all selected notes', async (t) => {
    const original = process.env.TAVILY_API_KEY;
    process.env.TAVILY_API_KEY = 'fixture-key';
    t.after(() => {
        if (original === undefined) delete process.env.TAVILY_API_KEY;
        else process.env.TAVILY_API_KEY = original;
    });
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, 'https://api.tavily.com/search');
        assert.equal(JSON.parse(options.body).search_depth, 'basic');
        return Response.json({ results: [
            {
                url: 'https://www.fragrantica.com/perfume/Dior/Poison-218.html',
                raw_content: '# Poison Dior\nTop notes are Plum and Coriander; middle notes are Tuberose and Jasmine; base notes are Vanilla and Sandalwood.'
            },
            {
                url: 'https://www.fragrantica.com/perfume/Dior/Product-100.html',
                raw_content: '# Product\nTop notes are Plum and Orange; middle notes are Rose; base notes are Vanilla.\n## Reviews\nI smell Tuberose.'
            }
        ] });
    });
    const response = { status(code) { this.code = code; return this; }, json(value) { return value; } };
    const body = { noteCombination: true, notes: ['Plum', 'Tuberose'] };
    const { results } = await handler({ method: 'POST', body }, response);
    assert.deepEqual(results.map(item => item.name), ['Poison']);
});
