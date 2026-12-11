import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/ai.js';
import { TRANSLATIONS } from '../js/data.js';
import { ScentVisualization } from '../js/viz.js';

function mockCombinationModal(t) {
    const elements = new Map([
        ['combo-modal', { classList: new Set() }],
        ['combo-local-results', {}],
        ['combo-ai-results', {}],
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
    return { viz, local: elements.get('combo-local-results'), suggestions: elements.get('combo-ai-results') };
}

test('combination search shows exact collection matches while faster AI supplements load', async (t) => {
    const { viz, local, suggestions } = mockCombinationModal(t);
    let respond;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, '/api/ai');
        const { noteCombination, messages } = JSON.parse(options.body);
        assert.equal(noteCombination, true);
        assert.deepEqual(JSON.parse(messages.at(-1).content).english, ['Benzoin', 'Labdanum']);
        assert.ok(options.signal instanceof AbortSignal);
        return new Promise(resolve => { respond = resolve; });
    });

    const search = viz.runComboSearch();
    assert.match(local.innerHTML, /Chocolate & Salt/);
    assert.doesNotMatch(local.innerHTML, /Only benzoin/);
    assert.match(suggestions.innerHTML, /正在搜索/);
    const content = JSON.stringify({ results: [
        { name: 'Chocolate & Salt', brand: 'mucha' },
        { name: 'External match', brand: 'Another brand' }
    ] });
    respond(Response.json({ choices: [{ message: { content } }] }));
    await search;

    assert.match(suggestions.innerHTML, /External match/);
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

test('the proxy bounds Spark combination requests and returns a clear timeout', async (t) => {
    const settings = { AI_BASE_URL: 'https://example.com/v1', AI_API_KEY: 'test-key', AI_MODEL: 'spark-x2.6-4b' };
    for (const [name, value] of Object.entries(settings)) {
        const original = process.env[name];
        process.env[name] = value;
        t.after(() => {
            if (original === undefined) delete process.env[name];
            else process.env[name] = original;
        });
    }

    const controller = new AbortController();
    t.mock.method(AbortSignal, 'timeout', ms => {
        assert.equal(ms, 22000);
        return controller.signal;
    });
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, 'https://example.com/v1/chat/completions');
        assert.equal(options.signal, controller.signal);
        const body = JSON.parse(options.body);
        assert.equal(body.enable_thinking, false);
        assert.equal(body.max_tokens, 550);
        controller.abort();
        throw controller.signal.reason;
    });

    const response = {
        status(code) { this.code = code; return this; },
        json(value) { return value; }
    };
    const body = { noteCombination: true, messages: [{ role: 'user', content: 'Benzoin and labdanum' }] };
    assert.deepEqual(await handler({ method: 'POST', body }, response), { error: 'Note combination search timed out' });
    assert.equal(response.code, 504);
});
