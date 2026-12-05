import { db, isFirebaseConfigured } from './firebase-config.js';
import { collection, doc, getDoc, getDocs, query, setDoc, runTransaction, where, addDoc, updateDoc, deleteDoc, serverTimestamp, arrayUnion, increment, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-lite.js";

const LS_KEY = 'scent_collections';
const LEGACY_LS_KEY = 'scent_perfumes';
export const DEFAULT_COLLECTION_OWNER_EMAIL = 'fufenju@pku.edu.cn';
const OWNER_COLLECTION_RECOVERY_FLAG = 'ownerDefaultsRecovered';
const PUBLIC_PROFILES_COLLECTION = 'publicProfiles';

export const DEFAULT_VISIBILITY_SETTINGS = Object.freeze({
    publicCollection: false,
    publicCard: false
});

const SHARE_SCOPES = new Set(['private', 'card', 'collection']);

function cloneValue(value) {
    return JSON.parse(JSON.stringify(value));
}

function getDefaultCollectionName(index = 1, isEn = false) {
    return isEn ? `Collection ${index}` : `收藏夹 ${index}`;
}

function getUserDisplayName(user) {
    if (!user) return 'Scent Explorer';
    return user.displayName || (user.email ? user.email.split('@')[0] : 'Scent Explorer');
}

function normalizeShareScope(collection = {}) {
    if (SHARE_SCOPES.has(collection.shareScope)) return collection.shareScope;
    if (collection.publicCollectionEnabled) return 'collection';
    if (collection.publicCardEnabled) return 'card';
    return 'private';
}

export function createCollection(collection = {}, _defaultSettings = DEFAULT_VISIBILITY_SETTINGS, index = 1) {
    const shareScope = normalizeShareScope(collection);
    const isCollectionShared = shareScope === 'collection';
    const isCardShared = shareScope === 'card' || isCollectionShared;

    return {
        id: String(collection.id || `col-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
        name: String(collection.name || getDefaultCollectionName(index)).trim() || getDefaultCollectionName(index),
        perfumes: Array.isArray(collection.perfumes) ? cloneValue(collection.perfumes) : [],
        shareScope,
        publicCollectionEnabled: isCollectionShared,
        publicCardEnabled: isCardShared,
        cardTitle: String(collection.cardTitle || '').trim(),
        cardQuote: String(collection.cardQuote || '').trim(),
        musicId: String(collection.musicId || '').trim(),
        musicTitle: String(collection.musicTitle || '').trim(),
        musicComposer: String(collection.musicComposer || '').trim(),
        musicUrl: String(collection.musicUrl || '').trim(),
        musicProvider: String(collection.musicProvider || '').trim(),
        musicLinkLabel: String(collection.musicLinkLabel || '').trim(),
        musicReason: String(collection.musicReason || '').trim(),
        createdAt: collection.createdAt || new Date().toISOString(),
        updatedAt: collection.updatedAt || new Date().toISOString()
    };
}

function normalizeCollections(rawCollections = [], defaultSettings = DEFAULT_VISIBILITY_SETTINGS) {
    const source = Array.isArray(rawCollections) ? rawCollections : [];
    const normalized = source.map((item, index) => createCollection(item, defaultSettings, index + 1));
    return normalized.length > 0 ? normalized : [createCollection({}, defaultSettings, 1)];
}

function createSeedCollections(defaults = [], defaultSettings = DEFAULT_VISIBILITY_SETTINGS) {
    return normalizeCollections([
        {
            name: defaults.length > 0 ? '默认收藏夹' : getDefaultCollectionName(1),
            perfumes: defaults
        }
    ], defaultSettings);
}

function loadLocal(defaults, defaultSettings = DEFAULT_VISIBILITY_SETTINGS) {
    try {
        const storedCollections = localStorage.getItem(LS_KEY);
        if (storedCollections) {
            const parsed = JSON.parse(storedCollections);
            return normalizeCollections(parsed, defaultSettings);
        }

        const legacyPerfumes = localStorage.getItem(LEGACY_LS_KEY);
        if (legacyPerfumes) {
            const parsedPerfumes = JSON.parse(legacyPerfumes);
            if (Array.isArray(parsedPerfumes)) {
                return createSeedCollections(parsedPerfumes, defaultSettings);
            }
        }
    } catch (error) {
        // corrupted storage
    }

    return createSeedCollections(defaults, defaultSettings);
}

function saveLocal(collections) {
    localStorage.setItem(LS_KEY, JSON.stringify(collections));
}

function noteNames(values) {
    return Array.isArray(values) ? values.filter(note => typeof note === 'string') : [];
}

function publicCardPerfume(perfume) {
    const notes = perfume?.notes || {};
    return {
        name: String(perfume?.name || ''),
        notes: {
            top: noteNames(notes.top),
            middle: noteNames(notes.middle),
            base: noteNames(notes.base)
        }
    };
}

function buildScentNetwork(perfumes = []) {
    const nodeCounts = Object.create(null);
    const linkCounts = Object.create(null);

    perfumes.forEach((perfume) => {
        const uniqueNotes = [...new Set([
            ...(perfume.notes?.top || []),
            ...(perfume.notes?.middle || []),
            ...(perfume.notes?.base || [])
        ])];

        uniqueNotes.forEach(note => {
            nodeCounts[note] = (nodeCounts[note] || 0) + 1;
        });

        for (let i = 0; i < uniqueNotes.length; i += 1) {
            for (let j = i + 1; j < uniqueNotes.length; j += 1) {
                const key = JSON.stringify([uniqueNotes[i], uniqueNotes[j]].sort());
                linkCounts[key] = (linkCounts[key] || 0) + 1;
            }
        }
    });

    return {
        nodes: Object.entries(nodeCounts).map(([id, count]) => ({ id, count })),
        links: Object.entries(linkCounts).map(([key, value]) => {
            const [source, target] = JSON.parse(key);
            return { source, target, value };
        })
    };
}

function buildPublicCollectionFields(collectionData) {
    const collection = createCollection(collectionData);
    if (collection.shareScope === 'private') return null;

    const cardNetwork = buildScentNetwork(collection.perfumes.map(publicCardPerfume));
    const publicNotes = cardNetwork.nodes.map(node => node.id);
    return {
        collectionId: collection.id,
        collectionName: collection.name,
        shareScope: collection.shareScope,
        publicCollectionEnabled: collection.publicCollectionEnabled,
        publicCardEnabled: collection.publicCardEnabled,
        publicPerfumeCount: collection.perfumes.length,
        publicNoteSummary: publicNotes,
        publicCollectionPerfumes: collection.publicCollectionEnabled ? cloneValue(collection.perfumes) : [],
        publicCardNetwork: collection.publicCardEnabled ? cardNetwork : { nodes: [], links: [] },
        cardTitle: collection.cardTitle || '',
        cardQuote: collection.cardQuote || '',
        musicId: collection.musicId || '',
        musicTitle: collection.musicTitle || '',
        musicComposer: collection.musicComposer || '',
        musicUrl: collection.musicUrl || '',
        musicProvider: collection.musicProvider || '',
        musicLinkLabel: collection.musicLinkLabel || '',
        musicReason: collection.musicReason || '',
        updatedAt: collection.updatedAt
    };
}

function buildPublicDocFields(user, collections = [], communityVisible = true) {
    const publicCollections = communityVisible ? normalizeCollections(collections).map(buildPublicCollectionFields).filter(Boolean) : [];
    const aggregateNotes = new Set();
    let aggregatePerfumes = 0;

    publicCollections.forEach((item) => {
        item.publicNoteSummary.forEach(note => aggregateNotes.add(note));
        aggregatePerfumes += item.publicPerfumeCount;
    });

    return {
        isPublic: communityVisible && publicCollections.length > 0,
        communityVisible: !!communityVisible,
        publicDisplayName: getUserDisplayName(user),
        publicPhotoURL: user?.photoURL || '',
        publicCollectionCount: publicCollections.length,
        publicPerfumeCount: aggregatePerfumes,
        publicNoteSummary: Array.from(aggregateNotes),
        publicCollections
    };
}

export function loadLocalSync(defaults, defaultSettings = DEFAULT_VISIBILITY_SETTINGS) {
    return loadLocal(defaults, defaultSettings);
}

export function readLocalRecoverySources() {
    return [LS_KEY, LEGACY_LS_KEY].flatMap(key => {
        const value = localStorage.getItem(key);
        return value ? [JSON.parse(value)] : [];
    });
}

// Compare the fields that a collection save replaces. Ignore profile-only edits.
function collectionVersion(data = {}) {
    const value = [data.collections ?? data.perfumes ?? null, data.communityVisible ?? null];
    return JSON.stringify(value, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
        : item);
}

async function readCollectionDocument(ref, user) {
    try {
        return await getDoc(ref);
    } catch (error) {
        if (error.code === 'unauthenticated') {
            await user.getIdToken(true);
        } else if (['unavailable', 'deadline-exceeded', 'auth/network-request-failed'].includes(error.code)) {
            await new Promise(resolve => setTimeout(resolve, 600));
        } else {
            throw error;
        }
        return getDoc(ref);
    }
}

export async function loadPerfumes(user, defaults) {
    if (!isFirebaseConfigured || !user) return { collections: createSeedCollections([]), communityVisible: false, version: null };
    const ref = doc(db, 'users', user.uid);
    const snap = await readCollectionDocument(ref, user);
    const data = snap.exists() ? snap.data() : {};
    const version = collectionVersion(data);

    if (Array.isArray(data.collections)) {
        const collections = normalizeCollections(data.collections);
        const hasPublishedCollection = collections.some(item => item.shareScope !== 'private');
        const communityVisible = typeof data.communityVisible === 'boolean'
            ? data.communityVisible
            : hasPublishedCollection;
        return { collections, communityVisible, version };
    }

    const ownsDefaultCollection = user.emailVerified && user.email === DEFAULT_COLLECTION_OWNER_EMAIL;
    const legacyPerfumes = Array.isArray(data.perfumes) ? data.perfumes : [];
    const recoverDefaults = ownsDefaultCollection && legacyPerfumes.length === 0 && !data[OWNER_COLLECTION_RECOVERY_FLAG];
    const collections = createSeedCollections(recoverDefaults ? defaults : legacyPerfumes);
    if (data.collections != null || (data.perfumes != null && !Array.isArray(data.perfumes))) throw new Error('invalid-collection-data');
    return { collections, communityVisible: false, version };
}

export async function loadPublicUsers(currentUser = null) {
    if (!isFirebaseConfigured) return [];

    const snap = await getDocs(query(collection(db, PUBLIC_PROFILES_COLLECTION), where('isPublic', '==', true)));
    return snap.docs.filter(item => item.id !== currentUser?.uid).flatMap((item) => {
        const data = item.data();
        const ownerName = data.publicDisplayName || 'Scent Explorer';
        const ownerPhotoURL = data.publicPhotoURL || '';
        const publicCollections = Array.isArray(data.publicCollections) ? data.publicCollections : [];

        return publicCollections.map((entry) => ({
            uid: item.id,
            ownerName,
            photoURL: ownerPhotoURL,
            name: ownerName,
            collectionId: entry.collectionId,
            collectionName: entry.collectionName || getDefaultCollectionName(1),
            shareScope: normalizeShareScope(entry),
            publicCollectionEnabled: !!entry.publicCollectionEnabled,
            publicCardEnabled: !!entry.publicCardEnabled,
            publicPerfumeCount: Number.isFinite(entry.publicPerfumeCount) ? entry.publicPerfumeCount : 0,
            publicNoteSummary: noteNames(entry.publicNoteSummary),
            publicCollectionPerfumes: Array.isArray(entry.publicCollectionPerfumes) ? entry.publicCollectionPerfumes : [],
            publicCardNetwork: entry.publicCardNetwork && Array.isArray(entry.publicCardNetwork.nodes)
                ? entry.publicCardNetwork
                : buildScentNetwork((Array.isArray(entry.publicCardPerfumes) ? entry.publicCardPerfumes : []).map(publicCardPerfume)),
            cardTitle: entry.cardTitle || '',
            cardQuote: entry.cardQuote || '',
            musicId: entry.musicId || '',
            musicTitle: entry.musicTitle || '',
            musicComposer: entry.musicComposer || '',
            musicUrl: entry.musicUrl || '',
            musicProvider: entry.musicProvider || '',
            musicLinkLabel: entry.musicLinkLabel || '',
            musicReason: entry.musicReason || '',
            updatedAt: entry.updatedAt || ''
        }));
    });
}

const CARD_LIKES_COLLECTION = 'cardLikes';
const CARD_COMMENTS_COLLECTION = 'cardComments';
const MAX_COMMENT_LEN = 500;

function cardSocialId(ownerUid, collectionId) {
    return `${ownerUid}_${collectionId}`;
}

export async function loadCardLikes(ownerUid, collectionId, currentUid = null) {
    if (!isFirebaseConfigured || !ownerUid || !collectionId) return { count: 0, likedByMe: false };
    try {
        const snap = await getDoc(doc(db, CARD_LIKES_COLLECTION, cardSocialId(ownerUid, collectionId)));
        if (!snap.exists()) return { count: 0, likedByMe: false };
        const data = snap.data();
        const likers = Array.isArray(data.likers) ? data.likers : [];
        return {
            count: Number.isFinite(data.count) ? data.count : likers.length,
            likedByMe: currentUid ? likers.includes(currentUid) : false
        };
    } catch (error) {
        return { count: 0, likedByMe: false };
    }
}

export async function toggleCardLike(ownerUid, collectionId, currentUser) {
    if (!isFirebaseConfigured || !currentUser) throw new Error('not-signed-in');
    if (!currentUser.emailVerified) throw new Error('email-not-verified');
    const ref = doc(db, CARD_LIKES_COLLECTION, cardSocialId(ownerUid, collectionId));
    const snap = await getDoc(ref);
    const data = snap.exists() ? snap.data() : null;
    const likers = data && Array.isArray(data.likers) ? data.likers : [];
    const alreadyLiked = likers.includes(currentUser.uid);
    if (alreadyLiked) {
        const nextLikers = likers.filter(u => u !== currentUser.uid);
        await setDoc(ref, {
            ownerUid,
            collectionId,
            likers: nextLikers,
            count: nextLikers.length
        }, { merge: true });
        return { count: nextLikers.length, likedByMe: false };
    }
    await setDoc(ref, {
        ownerUid,
        collectionId,
        likers: arrayUnion(currentUser.uid),
        count: increment(1)
    }, { merge: true });
    return { count: (data?.count || likers.length) + 1, likedByMe: true };
}

export async function loadCardComments(ownerUid, collectionId, currentUid = null) {
    if (!isFirebaseConfigured || !ownerUid || !collectionId) return [];
    const ref = collection(db, CARD_COMMENTS_COLLECTION);
    const cardFilters = [
        where('cardOwnerUid', '==', ownerUid),
        where('collectionId', '==', collectionId)
    ];
    // Rules require the query itself to exclude other authors' hidden comments.
    const maxComments = 80;
    async function readNewest(filters) {
        try {
            return await getDocs(query(ref, ...cardFilters, ...filters,
                orderBy('createdAt', 'desc'), limit(maxComments)));
        } catch (error) {
            // A bounded equality read still works while the composite index is being built.
            const snapshot = await getDocs(query(ref, ...cardFilters, ...filters, limit(maxComments + 1)));
            if (snapshot.size > maxComments) throw error;
            return snapshot;
        }
    }
    const requests = [readNewest([where('isHidden', '==', false)])];
    if (currentUid) {
        requests.push(readNewest([where('isHidden', '==', true), where('authorUid', '==', currentUid)])
            .catch(() => null));
    }
    const snapshots = await Promise.all(requests);
    return snapshots.filter(Boolean).flatMap(snap => snap.docs)
        .map(item => {
            const data = item.data() || {};
            const reportedBy = Array.isArray(data.reportedBy) ? data.reportedBy : [];
            const isHidden = !!data.isHidden;
            const isAuthor = currentUid && data.authorUid === currentUid;
            if (isHidden && !isAuthor) return null;
            return {
                id: item.id,
                cardOwnerUid: data.cardOwnerUid,
                collectionId: data.collectionId,
                authorUid: data.authorUid,
                authorName: data.authorName || 'Scent Explorer',
                authorPhotoURL: data.authorPhotoURL || '',
                text: data.text || '',
                createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : (typeof data.createdAt === 'number' ? data.createdAt : Date.now()),
                isHidden,
                reportedByMe: currentUid ? reportedBy.includes(currentUid) : false,
                isAuthor
            };
        })
        .filter(Boolean)
        .sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0))
        .slice(0, maxComments);
}

export async function postCardComment(ownerUid, collectionId, currentUser, text, displayName, photoURL = '') {
    if (!isFirebaseConfigured || !currentUser) throw new Error('not-signed-in');
    if (!currentUser.emailVerified) throw new Error('email-not-verified');
    const clean = String(text || '').trim().slice(0, MAX_COMMENT_LEN);
    if (clean.length < 2) throw new Error('comment-too-short');
    const ref = collection(db, CARD_COMMENTS_COLLECTION);
    const docRef = await addDoc(ref, {
        cardOwnerUid: ownerUid,
        collectionId,
        authorUid: currentUser.uid,
        authorName: displayName || 'Scent Explorer',
        authorPhotoURL: photoURL || '',
        text: clean,
        createdAt: serverTimestamp(),
        isHidden: false,
        reportedBy: []
    });
    return docRef.id;
}

export async function reportCardComment(commentId, currentUser) {
    if (!isFirebaseConfigured || !currentUser) throw new Error('not-signed-in');
    if (!currentUser.emailVerified) throw new Error('email-not-verified');
    const ref = doc(db, CARD_COMMENTS_COLLECTION, commentId);
    await updateDoc(ref, {
        isHidden: true,
        reportedBy: arrayUnion(currentUser.uid)
    });
}

export async function deleteCardComment(commentId) {
    if (!isFirebaseConfigured) throw new Error('not-configured');
    const ref = doc(db, CARD_COMMENTS_COLLECTION, commentId);
    await deleteDoc(ref);
}

export async function savePerfumes(user, collections, { communityVisible, syncPublic }, expectedVersion) {
    const normalizedCollections = normalizeCollections(collections);
    const ref = doc(db, 'users', user.uid);
    await runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        if (collectionVersion(snap.data()) !== expectedVersion) throw new Error('collection-conflict');
        tx.set(ref, {
            collections: normalizedCollections, communityVisible,
            ...(user.emailVerified && user.email === DEFAULT_COLLECTION_OWNER_EMAIL ? { [OWNER_COLLECTION_RECOVERY_FLAG]: true } : {})
        }, { merge: true });
        if (syncPublic) {
            tx.set(doc(db, PUBLIC_PROFILES_COLLECTION, user.uid), buildPublicDocFields(user, normalizedCollections, communityVisible));
        }
    });
    return collectionVersion({ collections: normalizedCollections, communityVisible });
}
