import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/ai.js';
import { buildFallbackIdentity, chooseAnotherCollectionTrack, generateCollectionIdentity } from '../js/ai-service.js';

const collection = {
    name: 'My fragrances',
    perfumes: Array.from({ length: 20 }, (_, i) => ({
        name: `Fragrance ${i + 1}`,
        notes: { top: ['玫瑰'], unlayered: i === 19 ? ['鸢尾', '蜂蜜'] : [] }
    }))
};

test('a large collection sends the latest fragrance and a short list of suitable tracks', async (t) => {
    const { signal } = new AbortController();
    const fakeTitle = 'A honeyed evening';
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
        assert.equal(options.signal, signal);
        const { collectionIdentity, messages } = JSON.parse(options.body);
        assert.equal(collectionIdentity, true);
        const context = JSON.parse(messages.at(-1).content);
        assert.equal(context.perfumeCount, 20);
        assert.equal(context.perfumeNames.at(-1), 'Fragrance 20');
        assert.deepEqual(context.latestFragranceNotes, ['玫瑰', '鸢尾', '蜂蜜']);
        assert.equal(context.musicCatalog.length, 8);
        return {
            ok: true,
            json: async () => ({
                choices: [{ message: { content: JSON.stringify({
                    cardTitle: fakeTitle, musicId: 'not-in-catalog', musicReason: 'Unsupported selection'
                }) } }]
            })
        };
    });

    const fallback = buildFallbackIdentity(collection, 'en');
    const identity = await generateCollectionIdentity(collection, 'en', { signal });
    assert.equal(identity.cardTitle, fakeTitle);
    assert.equal(identity.musicId, fallback.musicId);
    assert.equal(identity.musicReason, fallback.musicReason);
});

test('changing tracks traverses suitable alternatives without remote matching', () => {
    const first = buildFallbackIdentity(collection, 'en');
    const second = chooseAnotherCollectionTrack(collection, 'en');
    const third = chooseAnotherCollectionTrack({ ...collection, musicId: second.musicId }, 'en');
    assert.equal(new Set([first.musicId, second.musicId, third.musicId]).size, 3);
    assert.match(third.musicUrl, /^https:\/\//);
});

test('card requests use a bounded Spark completion with thinking disabled', async (t) => {
    const settings = { AI_BASE_URL: 'https://example.com/v1', AI_API_KEY: 'test-key', AI_MODEL: 'spark-x2.6-4b' };
    for (const [name, value] of Object.entries(settings)) {
        const original = process.env[name];
        process.env[name] = value;
        t.after(() => {
            if (original === undefined) delete process.env[name];
            else process.env[name] = original;
        });
    }

    const calls = [];
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
        calls.push(options);
        return Response.json({ choices: [{ message: { content: '{}' } }] });
    });
    const messages = [{ role: 'user', content: 'Write a card title.' }];
    const response = {
        status(code) { this.code = code; return this; },
        json(value) { return value; }
    };

    await handler({ method: 'POST', body: { messages, collectionIdentity: true } }, response);
    const card = JSON.parse(calls[0].body);
    assert.equal(response.code, 200);
    assert.equal(card.model, 'spark-x2.6-4b');
    assert.equal(card.enable_thinking, false);
    assert.equal(card.max_tokens, 384);
    assert.ok(calls[0].signal instanceof AbortSignal);

    await handler({ method: 'POST', body: { messages } }, response);
    assert.deepEqual(JSON.parse(calls[1].body), { model: 'spark-x2.6-4b', messages, temperature: 0.9 });
    assert.equal(calls[1].signal, undefined);
});

test('empty model output cannot replace the initial card', async (t) => {
    const content = JSON.stringify({ cardTitle: {}, cardQuote: '高级感', musicId: 'unknown' });
    t.mock.method(globalThis, 'fetch', async () => Response.json({ choices: [{ message: { content } }] }));
    await assert.rejects(generateCollectionIdentity(collection), /ai-empty-identity/);
});
