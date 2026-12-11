import assert from 'node:assert/strict';
import test from 'node:test';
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
        const { messages } = JSON.parse(options.body);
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
