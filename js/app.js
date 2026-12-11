import { ALL_INGREDIENTS, localizeCollectionName, localizeScentName, TRANSLATIONS, PROFILE_COLORS } from './data.js';
import { AuthSystem } from './auth.js';
import { ScentVisualization } from './viz.js';
import { buildFallbackIdentity, generateCollectionIdentity, generateCollectionMusicPairing } from './ai-service.js';
import { createCollection, loadPerfumes, loadPublicUsers, savePerfumes, loadCardLikes, toggleCardLike, loadCardComments, postCardComment, reportCardComment, deleteCardComment } from './store.js';
import { askScentAdvisor, lookupPerfumeNotes } from './ai-service.js';
import { beginButtonFeedback } from './ui-feedback.js';
import { missingPerfumes, parseInventory } from './recovery.js';
import { DEFAULT_COLLECTION_OWNER_EMAIL, readLocalRecoverySources } from './store.js';
import { allPerfumeNotes, formatManualNotes, parseManualNotes, parseScentNotes, unlayeredEvidence } from './note-input.js';

const NOTE_LAYERS = ['top', 'middle', 'base'];
const NOTE_FIELDS = [...NOTE_LAYERS, 'unlayered'];

const DEFAULT_PERFUMES = [
    { id: 1, name: "蓦岚 青藤", brand: "", notes: { top: ["苦橙", "罗勒"], middle: ["常春藤"], base: ["小豆蔻", "橡木苔"] } },
    { id: 2, name: "银杉 泥煤", brand: "", notes: { top: ["威士忌", "小豆蔻", "烟雾"], middle: ["麦芽", "康乃馨", "茉莉", "橡木"], base: ["檀香木", "广藿香", "黄葵", "香草", "零陵香豆"] } },
    { id: 3, name: "天乐 天乐", brand: "", notes: { top: ["醛", "尤加利", "香柠檬", "薄荷", "杜松"], middle: ["迷迭香", "苦橙叶", "薰衣草", "劳丹脂", "乳香"], base: ["沉香(乌木)", "檀香木", "香根草", "广藿香", "琥珀", "麝香"] } },
    { id: 4, name: "天乐 不要惊动爱情", brand: "", notes: { top: ["海藻", "干邑白兰地", "蓝色洋甘菊"], middle: ["橙花", "紫罗兰叶", "乳香"], base: ["白松香", "橡木", "龙涎香"] } },
    { id: 5, name: "梅森马吉拉 梧叶秋声", brand: "", notes: { top: ["粉红胡椒", "小豆蔻"], middle: ["肉豆蔻", "胡萝卜籽", "乳香"], base: ["雪松", "苔藓", "冷杉香脂"] } },
    { id: 6, name: "Jébilly 娘惹黄姜", brand: "", notes: { top: ["香柠檬", "茶叶", "薄荷"], middle: ["茉莉", "大米", "生姜"], base: ["香根草"] } },
    { id: 7, name: "FLORAMUSE 摩登薄荷", brand: "", notes: { top: ["绿薄荷", "柠檬", "丁香", "粉红胡椒"], middle: ["茉莉", "生姜", "苹果"], base: ["香草", "桃花心木", "雪松"] } },
    { id: 8, name: "FLORAMUSE 晚风", brand: "", notes: { top: ["菩提花", "香柠檬", "苦橙叶"], middle: ["龙蒿", "椴树花", "茉莉", "玫瑰", "铃兰", "月桂叶"], base: ["洋槐", "干草", "柠檬", "马鞭草"] } },
    { id: 9, name: "FLORAMUSE 雨后", brand: "", notes: { top: ["芫荽", "青草", "树莓"], middle: ["梧桐", "胡椒", "小豆蔻", "老鹳草"], base: ["香根草", "柏树"] } },
    { id: 10, name: "One Day Taipei台北", brand: "", notes: { top: ["豆乳", "米香", "芋头"], middle: ["愈创木", "鸢尾"], base: ["麝香", "香根草", "檀香木"] } },
    { id: 11, name: "五朵里 鸭屎香", brand: "", notes: { top: ["香柠檬", "莎草", "辛香料"], middle: ["乌龙茶", "兰花"], base: ["香根草", "愈创木", "不凋花"] } },
    { id: 12, name: "花宫娜天芥菜生姜heliotrope gingembre", brand: "", notes: { top: ["佛手柑", "橙子"], middle: ["玫瑰", "肉桂", "姜", "苹果"], base: ["天芥菜", "零陵香豆", "焦糖"] } },
    { id: 13, name: "hellenist梦神之臂", brand: "", notes: { top: ["紫罗兰叶", "桃子", "天芥菜"], middle: ["鸢尾草", "紫罗兰", "榛木"], base: ["香草", "零陵香豆", "喀什米尔木"] } },
    { id: 14, name: "费雷罗选集", brand: "", notes: { top: ["薄荷", "天竺葵", "苦橙", "柠檬", "香柠檬"], middle: ["广藿香", "马黛茶", "胡萝卜籽", "肉豆蔻"], base: ["冷杉", "零陵香豆", "愈创木", "安息香"] } },
    { id: 15, name: "曼谷", brand: "Cottee", notes: { top: ["佛手柑", "柠檬", "胡椒"], middle: ["黑醋栗", "白花"], base: ["琥珀", "香根草"] } },
    { id: 16, name: "半生瓜", brand: "MO MAKE", notes: { top: ["苦瓜", "青绿", "佛手柑", "黄瓜"], middle: ["仙客来", "蜜瓜", "铃兰"], base: ["白松香", "麝香", "百合"] } },
    { id: 17, name: "水仙", brand: "窄门", notes: { top: ["冷杉", "松叶", "薄荷", "柑橘"], middle: ["小花茉莉", "五月玫瑰", "水仙"], base: ["乳香", "沉香", "橡木苔", "奇楠"] } },
    { id: 18, name: "倔强草莓", brand: "天乐", notes: { top: ["黑加仑", "小青柑", "粉红胡椒"], middle: ["草莓", "金橘", "广藿香", "依兰", "桂花"], base: ["葡萄柚", "龙涎香", "香草", "麝香"] } },
    { id: 19, name: "不焦绿", brand: "减法", notes: { top: ["摩洛哥艾蒿", "香柠檬", "大黄"], middle: ["甜罗勒", "迷迭香", "苦橙叶", "白茉莉"], base: ["广藿香", "巴拉圭愈创木", "檀香"] } },
    { id: 20, name: "薄荷茶", brand: "", notes: { top: ["胡椒薄荷", "克莱门丁橘", "中式珠茶"], middle: ["鸢尾根", "小花茉莉", "咖啡"], base: ["香根草", "檀香木", "灰琥珀"] } },
    { id: 21, name: "雨崩", brand: "肌肤之味", notes: { top: ["普洱茶", "蕨类植物"], middle: ["墨红玫瑰", "白檀"], base: ["广藿香", "茶香"] } },
    { id: 22, name: "Maison 21G", brand: "", notes: { top: [], middle: ["茉莉", "麝香", "檀香"], base: [] } },
    { id: 23, name: "特洛伊莲花", brand: "Sifr Aromatics", notes: { top: ["黑麝香", "莲花"], middle: ["广藿香", "茶叶", "月桂叶"], base: ["檀香", "雪松"] } },
    { id: 24, name: "Mutsu", brand: "Sifr Aromatics", notes: { top: ["柠檬"], middle: ["青梨", "青苹果"], base: ["花香麝香"] } },
    { id: 25, name: "Matcha 抹茶", brand: "The Perfume Oil Factory", notes: { top: ["抹茶", "杏桃", "罗勒", "香柠檬"], middle: ["百合", "甜瓜", "仙客来"], base: ["绿茶", "麝香", "香根草", "广藿香"] } },
    { id: 26, name: "无名 Unknown", brand: "", notes: { top: [], middle: ["铃兰", "阿萨姆红茶", "黑醋栗"], base: [] } },
    { id: 27, name: "Fennel 茴香", brand: "ann fragrance", notes: { top: ["新鲜茴香"], middle: ["葛缕子", "莳萝籽"], base: ["八角茴香"] } },
    { id: 28, name: "L'Iris 鸢尾", brand: "Santa Maria Novella 圣塔玛利亚诺维拉", notes: { top: ["白松香", "四川花椒", "奈若利橙花"], middle: ["天竺葵", "黄玉兰", "小花茉莉"], base: ["佛罗伦萨鸢尾", "麝香", "龙涎香"] } },
    { id: 29, name: "POLAR STAR 北极星1902", brand: "MUCHA 穆夏", notes: { top: ["佛手柑", "柠檬", "香橙", "薄荷"], middle: ["绿叶", "雪绒花", "马黛茶", "木质香"], base: ["橡木苔", "香草", "麝香"] } },
    { id: 30, name: "Chocolate & Salt 巧克力与盐", brand: "MUCHA 穆夏", notes: { top: ["蜜橘", "海盐", "佛手柑"], middle: ["黑巧克力", "芫荽", "迷迭香"], base: ["劳丹脂", "广藿香", "香草", "安息香"] } },
    { id: 31, name: "Cherry Chocolate 樱桃巧克力1897", brand: "MUCHA 穆夏", notes: { top: ["樱桃", "阿玛雷托", "肉豆蔻"], middle: ["玫瑰", "安息香", "巧克力", "可可"], base: ["广藿香", "麝香", "香草", "琥珀"] } },
    { id: 32, name: "Patchouli Lavender Vanilla 广藿香薰衣草香草", brand: "SABON", notes: { top: ["薰衣草"], middle: ["琥珀", "广藿香", "薰衣草花"], base: ["香草", "岩玫瑰树脂"] } },
    { id: 33, name: "Infusion de Rhubarbe 绯裙黄良", brand: "Prada 普拉达", notes: { top: ["绿柑橘"], middle: ["大黄", "玫瑰"], base: ["白麝香"] } },
    { id: 34, name: "You Or Someone Like You 你或像你的人", brand: "Etat Libre d'Orange 解放橘郡", notes: { top: ["薄荷", "葡萄柚", "香柠檬", "茴香"], middle: ["绿叶", "醋栗叶", "玫瑰", "Hedione"], base: ["白麝香"] } },
    { id: 35, name: "Whiskey Sour at 23:59 23:59的威士忌酸", brand: "SCENT CHANT 宣香", notes: { top: ["橙皮", "茶", "苹果"], middle: ["香草", "兰花", "鼠尾草"], base: ["柚木", "雪松", "香脂冷杉"] } },
    { id: 36, name: "White Tea 白茶", brand: "SABON", notes: { top: ["无花果", "柠檬", "茉莉"], middle: ["白茶", "小豆蔻", "肉豆蔻"], base: ["紫罗兰", "雪松", "百里香"] } },
    { id: 37, name: "Spearmint 绿薄荷", brand: "handhandhand 叁手", notes: { top: ["艾草", "薄荷", "留兰香"], middle: ["薰衣草", "尤加利", "布枯叶", "广藿香"], base: ["雪松", "檀香", "琥珀"] } },
    { id: 38, name: "Bottega Floral 花卉小铺", brand: "MARMAR;D", notes: { top: ["绿叶", "柠檬", "草本"], middle: ["玫瑰", "茉莉", "栀子花"], base: ["木质香", "依兰"] } },
    { id: 39, name: "Thays 泰斯", brand: "Fueguia 1833", notes: { top: [], middle: ["马黛花", "绿茶", "柠檬", "木兰", "安息香", "丁香", "豆蔻", "葡萄柚"], base: [] } },
    { id: 40, name: "玉香 Formosa Beau-Tea", brand: "P.Seven 奉茶系列", notes: { top: ["清新香槟果香"], middle: ["东方美人茶"], base: ["丝绒麝香"] } }
];

class ScentMateApp {
    constructor() {
        const initialCollections = [createCollection({}, undefined, 1)];
        this.state = {
            currentLang: localStorage.getItem('scent_lang') || 'zh',
            currentView: 'home',
            ownedCollections: initialCollections,
            activeCollectionId: initialCollections[0]?.id || null,
            myPerfumes: initialCollections[0]?.perfumes || [],
            collectionProfile: null,
            cardProfile: null,
            publicUsers: [],
            editingId: null,
            searchQuery: ''
        };
        this.currentUser = null;
        this.collectionSession = { status: 'loading' };

        this.auth = new AuthSystem(this);
        this.viz = new ScentVisualization(this);
    }

    getOwnedCollections() {
        return Array.isArray(this.state.ownedCollections) ? this.state.ownedCollections : [];
    }

    getActiveOwnedCollection() {
        return this.getOwnedCollections().find(item => item.id === this.state.activeCollectionId) || this.getOwnedCollections()[0] || null;
    }

    getAllOwnedPerfumes() {
        return this.getOwnedCollections().flatMap(item => item.perfumes || []);
    }

    setOwnedCollections(collections, { activeCollectionId = null } = {}) {
        const safeCollections = Array.isArray(collections) && collections.length > 0
            ? collections
            : [createCollection({}, undefined, 1)];
        const targetId = activeCollectionId || this.state.activeCollectionId || safeCollections[0].id;
        const activeCollection = safeCollections.find(item => item.id === targetId) || safeCollections[0];

        this.state.ownedCollections = safeCollections;
        this.state.activeCollectionId = activeCollection.id;
        this.state.myPerfumes = activeCollection.perfumes || [];
    }

    updateActiveCollection(updater) {
        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return null;

        const nextCollections = this.getOwnedCollections().map((item) => {
            if (item.id !== activeCollection.id) return item;
            const updated = updater({ ...item, perfumes: JSON.parse(JSON.stringify(item.perfumes || [])) });
            return {
                ...updated,
                updatedAt: new Date().toISOString()
            };
        });

        this.setOwnedCollections(nextCollections, { activeCollectionId: activeCollection.id });
        return this.getActiveOwnedCollection();
    }

    getCollectionDefaultName() {
        const isEn = this.state.currentLang === 'en';
        return isEn ? `Collection ${this.getOwnedCollections().length + 1}` : `收藏夹 ${this.getOwnedCollections().length + 1}`;
    }

    // Called by AuthSystem whenever the auth state resolves/changes.
    async onAuthChanged(user) {
        const session = { status: 'loading', queue: Promise.resolve() };
        this.collectionSession = session;
        this.communityVisible = false;
        this.sharingSave = null;
        this.sharingDraft = null;
        document.getElementById('sharing-modal').classList.remove('active');
        this.currentUser = user;
        this.clearAdvisorSession();
        this.resetCollectionSearch();
        this.setOwnedCollections([]);
        document.getElementById('add-modal').classList.remove('active');
        document.getElementById('ai-lookup-preview-modal').classList.remove('active');
        this.renderPerfumeList();
        if (this.state.currentView === 'card') this.viz.renderCard();
        try {
            const { collections, version, communityVisible } = await loadPerfumes(user, DEFAULT_PERFUMES);
            if (this.collectionSession !== session) return;
            session.version = version;
            this.communityVisible = communityVisible;
            this.auth.communityVisible = communityVisible;
            session.status = 'ready';
            this.setOwnedCollections(collections);
            session.confirmed = this.captureCollectionState();
        } catch (e) {
            if (this.collectionSession !== session) return;
            session.status = 'error';
            session.errorCode = e.code || (e.message === 'invalid-collection-data' ? e.message : '');
        }
        if (!user && this.state.currentView === 'profile') this.navigate('home');
        this.renderPerfumeList();
        if (this.state.currentView === 'card') this.viz.renderCard();
        if (this.state.currentView === 'social') this.renderSocial();
        if (this.state.currentView === 'profile') this.auth.renderProfileView(true);
    }

    captureCollectionState() {
        return {
            collections: this.getOwnedCollections(),
            activeCollectionId: this.state.activeCollectionId
        };
    }

    restoreCollectionState(snapshot) {
        this.setOwnedCollections(snapshot.collections, { activeCollectionId: snapshot.activeCollectionId });
        this.renderPerfumeList();
        if (this.state.currentView === 'card') this.viz.renderCard();
    }

    async persistCollections(nextCollections, { activeCollectionId = this.state.activeCollectionId, successMessage = '' } = {}) {
        const session = this.collectionSession;
        this.setOwnedCollections(nextCollections, { activeCollectionId });
        this.renderPerfumeList();
        if (this.state.currentView === 'card') this.viz.renderCard();

        if (!await this.persist(nextCollections)) {
            if (this.collectionSession === session && this.getOwnedCollections() === nextCollections) {
                this.restoreCollectionState(session.confirmed);
            }
            return false;
        }
        if (successMessage) this.showToast(successMessage, 'success');
        return true;
    }

    async persist(nextCollections = this.getOwnedCollections(), options = {}) {
        const session = this.collectionSession;
        const user = this.currentUser;
        if (!user || session.status !== 'ready') return false;
        const snapshot = { collections: nextCollections, activeCollectionId: this.state.activeCollectionId };
        const isEn = this.state.currentLang === 'en';
        this.showToast(isEn ? 'Saving to cloud…' : '正在保存到云端…', 'info');
        try {
            const write = session.queue.then(async () => {
                if (session !== this.collectionSession) return false;
                const communityVisible = options.communityVisible ?? this.communityVisible;
                const syncPublic = !!(options.syncPublic || communityVisible || this.communityVisible);
                session.version = await savePerfumes(user, nextCollections, { communityVisible, syncPublic }, session.version);
                if (session !== this.collectionSession) return false;
                this.communityVisible = communityVisible;
                session.confirmed = snapshot;
                return true;
            });
            session.queue = write.catch(() => {});
            return await write;
        } catch (e) {
            if (session !== this.collectionSession) return false;
            if (e.message === 'collection-conflict') {
                this.showToast(isEn ? 'Collection changed elsewhere. Reload before saving.' : '收藏已在其他页面更新，请刷新后再保存。', 'error');
                return false;
            }
            this.showToast(isEn ? 'Not saved to the cloud yet. Please retry.' : '尚未保存到云端，请重试。', 'error');
            return false;
        }
    }

    // Guard for write-side actions that don't make sense without an account
    // (e.g. saving a perfume, creating/renaming/deleting a collection, toggling
    // public visibility, kicking off AI naming or music pairing). Shows a toast,
    // pops the login modal, and returns false so the caller can early-exit.
    // Returns true when there's a signed-in user and the caller may proceed.
    requireLogin(message) {
        const isEn = this.state.currentLang === 'en';
        if (this.sharingSave?.session === this.collectionSession) {
            this.showToast(isEn ? 'Saving sharing settings…' : '正在保存公开设置…', 'info');
            return false;
        }
        if (this.currentUser) {
            if (this.collectionSession.status === 'ready') return true;
            this.showToast(isEn ? 'Load your collection before editing.' : '请先加载收藏，再进行编辑。', 'info');
            return false;
        }
        this.showToast(message || (isEn ? 'Please sign in first' : '请先登录'), 'info');
        this.auth.openModal();
        return false;
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('show'));
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 2800);
    }

    init() {
        this.updateTexts();
        const collectionSearch = document.getElementById('collection-search');
        if (collectionSearch) collectionSearch.value = '';
        this.renderPerfumeList();
        this.initHomeAnimation();
        this.bindEvents();
        this.auth.init(); // sets up auth listener; onAuthChanged reloads the right data source
    }

    initHomeAnimation() {
        this.populateOrbs('hero-orbs', 'hero-orb', { count: 14, sizeMin: 60, sizeMax: 280, durMin: 6, durMax: 14 });
        this.populateOrbs('collection-orbs', 'collection-orb', { count: 6, sizeMin: 140, sizeMax: 320, durMin: 10, durMax: 18 });
    }

    populateOrbs(containerId, orbClass, { count, sizeMin, sizeMax, durMin, durMax }) {
        const container = document.getElementById(containerId);
        if (!container || container.childElementCount > 0) return;
        const colors = Object.values(PROFILE_COLORS);
        for (let i = 0; i < count; i++) {
            const orb = document.createElement('div');
            orb.className = orbClass;
            const size = sizeMin + Math.random() * (sizeMax - sizeMin);
            orb.style.width = `${size}px`;
            orb.style.height = `${size}px`;
            orb.style.background = colors[i % colors.length];
            orb.style.left = `${Math.random() * 100}%`;
            orb.style.top = `${Math.random() * 100}%`;
            orb.style.setProperty('--orb-dur', `${durMin + Math.random() * (durMax - durMin)}s`);
            orb.style.setProperty('--orb-delay', `${-Math.random() * 8}s`);
            container.appendChild(orb);
        }
    }

    bindEvents() {
        document.querySelectorAll('.nav-item').forEach(el => {
            el.addEventListener('click', (e) => {
                const viewId = e.target.getAttribute('data-view');
                if (viewId) this.navigate(viewId);
            });
        });
        document.querySelector('.logo').addEventListener('click', () => this.navigate('home'));
        document.getElementById('btn-manage-collection').addEventListener('click', () => this.navigate('collection'));
        document.getElementById('btn-home-card').addEventListener('click', () => this.navigate('card'));
        document.getElementById('btn-add-perfume').addEventListener('click', () => this.openAddModal());
        document.getElementById('btn-card-change-music')?.addEventListener('click', (event) => this.refreshActiveCollectionMusic(event.currentTarget));

        const searchInput = document.getElementById('collection-search');
        const unlockSearch = () => {
            if (!this.state.searchQuery) searchInput.value = '';
            searchInput.removeAttribute('readonly');
        };
        searchInput.addEventListener('focus', unlockSearch);
        searchInput.addEventListener('mousedown', unlockSearch);
        searchInput.addEventListener('input', (e) => {
            this.state.searchQuery = e.target.value.trim().toLowerCase();
            this.renderPerfumeList();
        });
        setTimeout(() => { if (!this.state.searchQuery) searchInput.value = ''; }, 500);
        
        // Modal closes
        document.querySelectorAll('[data-share-scope]').forEach(option => {
            option.addEventListener('click', () => this.setSharingDraftScope(option.getAttribute('data-share-scope')));
        });
        document.getElementById('btn-confirm-sharing')?.addEventListener('click', () => this.confirmCollectionSharing());
        document.querySelectorAll('.modal-close, .btn-cancel').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const overlay = e.target.closest('.modal-overlay');
                if (overlay.id === 'add-modal') this.perfumeForm?.imageController?.abort();
                overlay.classList.remove('active');
            });
        });

        document.getElementById('btn-save-perfume').addEventListener('click', () => this.savePerfume());

        // Add Perfume Smart Input Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                e.currentTarget.classList.add('active');
                document.getElementById(`tab-${e.currentTarget.dataset.tab}`).classList.add('active');
            });
        });

        // Smart Inputs
        const imageInput = document.getElementById('image-input');
        document.getElementById('btn-select-note-image').addEventListener('click', () => imageInput.click());
        imageInput.addEventListener('change', (e) => this.handleImageUpload(e));
        document.getElementById('btn-smart-parse').addEventListener('click', () => this.parseSmartInput());
        document.getElementById('btn-ai-lookup-notes')?.addEventListener('click', () => this.runAiLookupNotes());
        document.getElementById('btn-clear-notes')?.addEventListener('click', () => this.clearManualNotes());
        document.getElementById('manual-notes-unlayered').addEventListener('input', () =>
            this.renderUnlayeredSources(this.getManualNotes().unlayered));

        // Feedback
        document.getElementById('btn-open-feedback')?.addEventListener('click', () => this.openFeedbackModal());
        document.getElementById('feedback-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitFeedback();
        });

        // Advisor
        document.querySelectorAll('[data-open-advisor]').forEach(button => {
            button.addEventListener('click', () => this.openAdvisorModal());
        });
        document.getElementById('advisor-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = document.getElementById('advisor-input').value;
            this.sendAdvisorMessage(text);
        });
    }

    openAdvisorModal() {
        const modal = document.getElementById('advisor-modal');
        if (!modal) return;
        const card = this.getActiveCardProfile();
        const scope = card ? JSON.stringify([card.uid, card.collectionId]) : this.state.activeCollectionId;
        if (scope !== this.advisorScope) {
            this.clearAdvisorSession();
            this.advisorScope = scope;
        }
        modal.classList.add('active');
        this.renderAdvisorThread();
        this.renderAdvisorSuggestions();
        setTimeout(() => document.getElementById('advisor-input')?.focus(), 80);
    }

    clearAdvisorSession() {
        this.advisorRequest?.restore();
        this.advisorRequest = null;
        this.advisorScope = null;
        this.state.advisorHistory = [];
        document.getElementById('advisor-modal').classList.remove('active');
        document.getElementById('advisor-input').value = '';
        this.renderAdvisorThread();
    }

    renderAdvisorThread() {
        const thread = document.getElementById('advisor-thread');
        if (!thread) return;
        const t = this.getTranslation().advisor;
        const isEn = this.state.currentLang === 'en';
        const history = this.state.advisorHistory || [];
        if (!history.length) {
            thread.innerHTML = `<div class="advisor-empty">${this.escapeHtml(t.empty)}</div>`;
            return;
        }
        thread.innerHTML = history.map((m, idx) => {
            const cls = m.role === 'user' ? 'user' : `assistant${m.loading ? ' loading' : ''}${m.error ? ' error' : ''}`;
            const retry = m.error && m.retryFor
                ? `<button type="button" class="advisor-retry-btn" data-retry-index="${idx}">${this.escapeHtml(isEn ? 'Retry' : '重试')}</button>`
                : '';
            const links = (m.sources || []).map(({ url, title }, i) => {
                const a = document.createElement('a');
                a.href = url;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.textContent = `[${i + 1}] ${title}`;
                return a.outerHTML;
            });
            const text = this.escapeHtml(m.content);
            const answer = links.length ? text.replace(/\[(\d+)\]/g, (ref, n) => links[Number(n) - 1] || ref) : text;
            const references = links.length ? `<div>${isEn ? 'Official product pages' : '品牌官网商品页'}<br>${links.join('<br>')}</div>` : '';
            return `<div class="advisor-msg ${cls}"><div class="advisor-msg-bubble">${answer}${references}${retry}</div></div>`;
        }).join('');
        thread.querySelectorAll('.advisor-retry-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (document.getElementById('btn-advisor-send').disabled) return;
                const idx = Number(btn.dataset.retryIndex);
                const msg = this.state.advisorHistory[idx];
                if (!msg?.retryFor) return;
                this.state.advisorHistory.splice(idx - 1, 2);
                this.sendAdvisorMessage(msg.retryFor);
            });
        });
        thread.scrollTop = thread.scrollHeight;
    }

    renderAdvisorSuggestions() {
        const host = document.getElementById('advisor-suggestions');
        if (!host) return;
        const t = this.getTranslation().advisor;
        const history = this.state.advisorHistory || [];
        if (history.length) {
            host.innerHTML = '';
            return;
        }
        const suggestions = Array.isArray(t.suggestions) ? t.suggestions : [];
        host.innerHTML = suggestions.map(s => `<button type="button" class="advisor-suggestion-chip">${this.escapeHtml(s)}</button>`).join('');
        host.querySelectorAll('.advisor-suggestion-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('advisor-input').value = btn.textContent;
                this.sendAdvisorMessage(btn.textContent);
            });
        });
    }

    async sendAdvisorMessage(rawText) {
        const text = String(rawText || '').trim();
        if (!text || this.advisorRequest) return;
        const t = this.getTranslation().advisor;
        const buttonFeedback = beginButtonFeedback(document.getElementById('btn-advisor-send'), {
            loadingLabel: t.sending,
            successLabel: this.state.currentLang === 'en' ? 'Replied' : '已回复'
        });
        if (!buttonFeedback) return;
        this.advisorRequest = buttonFeedback;
        const history = this.state.advisorHistory;
        history.push({ role: 'user', content: text });
        const placeholderIndex = history.push({ role: 'assistant', content: t.thinking, loading: true }) - 1;
        document.getElementById('advisor-input').value = '';
        this.renderAdvisorThread();
        this.renderAdvisorSuggestions();

        try {
            const context = this.buildAdvisorContext();
            const messagesForApi = history
                .slice(0, placeholderIndex)
                .filter(m => !m.error && !m.loading)
                .map(m => ({ role: m.role, content: m.content }));
            const reply = await askScentAdvisor(messagesForApi, context, this.state.currentLang);
            if (this.advisorRequest !== buttonFeedback) return;
            history[placeholderIndex] = { role: 'assistant', ...reply };
            buttonFeedback.success(this.state.currentLang === 'en' ? 'Replied' : '已回复');
        } catch (error) {
            if (this.advisorRequest !== buttonFeedback) return;
            console.error('[advisor] request failed', error);
            const isEn = this.state.currentLang === 'en';
            const code = error?.code || error?.message || '';
            let detail = '';
            if (code.startsWith('ai-http-')) {
                const status = code.slice(8);
                detail = isEn ? `Server returned ${status}.` : `服务器返回 ${status}。`;
                if (status === '500') detail += isEn ? ' AI proxy env vars may be missing.' : ' AI 代理的环境变量可能未配置。';
                if (status === '429') detail += isEn ? ' Rate limit hit, wait a moment.' : ' 速率被限流，稍等几秒再试。';
                if (status === '401' || status === '403') detail += isEn ? ' API key invalid or expired.' : ' API key 失效或权限不足。';
            } else if (code === 'advisor-search-failed' || code === 'advisor-search-no-sources') {
                detail = isEn ? 'Web search could not verify sources for this answer. Please retry.' : '联网检索未能取得可核对的来源，请重试。';
            } else if (code === 'advisor-empty-reply') {
                detail = isEn ? 'Model returned an empty reply, try rephrasing.' : '模型返回了空回复，换个问法再试一下。';
            } else if (!navigator.onLine) {
                detail = isEn ? 'Looks like you are offline.' : '看起来你离线了。';
            } else {
                detail = isEn ? 'Network or unknown error.' : '网络或未知错误。';
            }
            if (error?.detail && typeof error.detail === 'string') {
                const trimmed = error.detail.replace(/\s+/g, ' ').slice(0, 240);
                if (trimmed) detail += `\n${trimmed}`;
            }
            history[placeholderIndex] = {
                role: 'assistant',
                content: `${t.error}\n${detail}`,
                error: true,
                retryFor: text
            };
            buttonFeedback.error(this.state.currentLang === 'en' ? 'Retry' : '请重试');
        } finally {
            if (this.advisorRequest === buttonFeedback) {
                this.advisorRequest = null;
                this.renderAdvisorThread();
            }
        }
    }

    buildAdvisorContext() {
        const data = this.processNetworkData();
        const meta = this.getCurrentCardCollectionMeta();
        const topSoulScents = [...data.nodes].sort((a, b) => b.count - a.count).slice(0, 6).map(n => n.id);
        const topPairs = [...data.links].sort((a, b) => b.value - a.value).slice(0, 6).map(l => ({
            source: l.source.id || l.source,
            target: l.target.id || l.target
        }));
        return {
            collectionName: meta?.name || meta?.collectionName || '',
            perfumes: this.getActiveCardPerfumes() || [],
            topSoulScents,
            topPairs
        };
    }

    openFeedbackModal() {
        const modal = document.getElementById('feedback-modal');
        if (!modal) return;
        modal.classList.add('active');
        const titleEl = document.getElementById('feedback-title');
        if (titleEl) setTimeout(() => titleEl.focus(), 50);
    }

    async submitFeedback() {
        const isEn = this.state.currentLang === 'en';
        const t = this.getTranslation().feedback;
        const titleEl = document.getElementById('feedback-title');
        const descEl = document.getElementById('feedback-description');
        const catEl = document.getElementById('feedback-category');
        const contactEl = document.getElementById('feedback-contact');
        const submitBtn = document.getElementById('btn-feedback-submit');
        if (submitBtn.disabled) return;
        const recovery = document.getElementById('feedback-recovery');
        if (recovery) recovery.hidden = true;
        const title = titleEl.value.trim();
        const description = descEl.value.trim();
        if (title.length < 4 || description.length < 10) {
            this.showToast(t.error_too_short, 'error');
            return;
        }
        const buttonFeedback = beginButtonFeedback(submitBtn, {
            loadingLabel: t.submitting,
            successLabel: isEn ? 'Sent' : '已提交'
        });
        if (!buttonFeedback) return;
        try {
            const submittedBy = this.currentUser
                ? this.auth.displayName(this.currentUser) + (this.currentUser.email ? ` <${this.currentUser.email}>` : '')
                : (isEn ? 'guest' : '游客');
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    description,
                    category: catEl.value,
                    contact: contactEl.value.trim(),
                    lang: this.state.currentLang,
                    submittedBy
                })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.ok || !Number.isInteger(data.number)) {
                const status = response.status;
                const reason = data.code === 'rate_limited' || status === 429
                    ? (isEn ? 'GitHub is rate limiting feedback.' : 'GitHub 暂时限制了反馈提交频率。')
                    : ([401, 403].includes(status) ? (isEn ? 'GitHub denied the site permission to create this issue.' : 'GitHub 拒绝了站点创建 Issue 的请求。') : t.error_failed);
                this.showFeedbackRecovery(reason);
                buttonFeedback.error(isEn ? 'Retry' : '请重试');
                return;
            }
            buttonFeedback.success(isEn ? 'Sent' : '已提交');
            this.showToast(data.number ? t.success_with_link.replace('{0}', data.number) : t.success, 'success');
            titleEl.value = '';
            descEl.value = '';
            contactEl.value = '';
            document.getElementById('feedback-modal').classList.remove('active');
        } catch (error) {
            this.showFeedbackRecovery(isEn ? 'Could not confirm submission. Check existing issues before retrying.' : '未能确认提交结果，请先查看已有 Issue 再重试。');
            buttonFeedback.error(isEn ? 'Retry' : '请重试');
        }
    }

    showFeedbackRecovery(reason) {
        let box = document.getElementById('feedback-recovery');
        if (!box) {
            box = document.createElement('div');
            box.id = 'feedback-recovery';
            box.setAttribute('role', 'status');
            box.innerHTML = '<p></p><a target="_blank" rel="noopener noreferrer"></a>';
            document.getElementById('feedback-form').append(box);
        }
        const link = box.querySelector('a');
        const isEn = this.state.currentLang === 'en';
        box.querySelector('p').textContent = reason;
        link.textContent = isEn ? 'Continue on GitHub with this draft' : '带上当前草稿，去 GitHub 提交';
        const updateDraft = () => {
            const url = new URL('https://github.com/FenjuFu/ScentMate/issues/new');
            url.searchParams.set('title', '[反馈] ' + document.getElementById('feedback-title').value.trim());
            url.searchParams.set('body', document.getElementById('feedback-description').value.trim());
            link.href = url.href;
        };
        updateDraft();
        link.onclick = updateDraft;
        box.hidden = false;
    }

    getTranslation() {
        return TRANSLATIONS[this.state.currentLang];
    }

    toggleLanguage() {
        this.state.currentLang = this.state.currentLang === 'zh' ? 'en' : 'zh';
        localStorage.setItem('scent_lang', this.state.currentLang);
        this.updateTexts();
        this.auth.updateUserNav();
        this.renderPerfumeList();
        if (this.state.currentView === 'card') {
            this.viz.renderCard();
            this.renderCardSocial();
        }
        if (this.state.currentView === 'social') this.renderSocial();
        if (this.state.currentView === 'profile') this.auth.renderProfileView(true);
    }

    updateTexts() {
        this.viz.updateSidebarToggle();
        const t = this.getTranslation();
        document.documentElement.lang = this.state.currentLang;
        document.title = t.page_title;
        document.querySelector('meta[name=description]').content = t.page_description;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const keys = el.getAttribute('data-i18n').split('.');
            let value = t;
            keys.forEach(k => { value = value ? value[k] : null; });
            if (value) el.innerHTML = value;
        });
        
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const keys = el.getAttribute('data-i18n-placeholder').split('.');
            let value = t;
            keys.forEach(k => { value = value ? value[k] : null; });
            if (value) el.setAttribute('placeholder', value);
        });
    }

    navigate(viewId) {
        if (viewId === 'collection' && this.state.collectionProfile) this.resetCollectionSearch();
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        document.getElementById(`view-${viewId}`).classList.add('active');
        
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const navItem = document.querySelector(`.nav-item[data-view="${viewId}"]`);
        if (navItem) navItem.classList.add('active');

        this.state.currentView = viewId;
        if (viewId === 'collection') this.state.collectionProfile = null;
        this.state.cardProfile = null;
        if (viewId === 'collection') this.renderPerfumeList();
        if (viewId === 'card') { this.viz.renderCard(); this.renderCardSocial(); }
        if (viewId === 'social') this.renderSocial();
        if (viewId === 'profile') this.auth.renderProfileView();
    }

    // --- Perfume Management ---
    renderPerfumeList() {
        const container = document.getElementById('perfume-list');
        const manager = document.getElementById('collection-manager');
        const t = this.getTranslation();
        const lang = this.state.currentLang;
        const isEn = lang === 'en';
        const q = this.state.searchQuery;
        const activeCollectionProfile = this.getActiveCollectionProfile();
        const isReadonlyCollection = !!activeCollectionProfile;
        const activePerfumes = this.getActiveCollectionPerfumes();
        const activeOwnedCollection = this.getActiveOwnedCollection();
        const titleEl = document.getElementById('collection-title');
        const addBtn = document.getElementById('btn-add-perfume');

        if (!isReadonlyCollection && this.collectionSession.status !== 'ready') {
            titleEl.textContent = t.collection.title;
            addBtn.style.display = 'none';
            manager.replaceChildren();
            const failed = this.collectionSession.status === 'error';
            container.textContent = isEn ? 'Loading collection…' : '正在读取收藏…';
            if (failed) {
                const code = this.collectionSession.errorCode;
                let message = isEn ? 'Could not load your collection.' : '收藏加载失败。';
                if (['unavailable', 'deadline-exceeded', 'auth/network-request-failed'].includes(code)) {
                    message = isEn ? 'Cloud storage is temporarily unreachable.' : '暂时无法连接云端收藏，请稍后重试。';
                } else if (['unauthenticated', 'auth/user-token-expired', 'auth/invalid-user-token'].includes(code)) {
                    message = isEn ? 'Your session expired. Sign in again.' : '登录已过期，请重新登录。';
                } else if (code === 'permission-denied') {
                    message = isEn ? 'Access denied. Check your signed-in account.' : '读取权限不足，请核对当前登录账号。';
                }
                const status = document.createElement('div');
                status.setAttribute('role', 'status');
                const description = document.createElement('p');
                description.textContent = code ? `${message} (${code})` : message;
                const retry = document.createElement('button');
                retry.className = 'btn-secondary';
                retry.textContent = isEn ? 'Retry' : '重新加载';
                retry.onclick = () => this.onAuthChanged(this.currentUser);
                status.append(description, retry);
                container.replaceChildren(status);
            }
            return;
        }

        if (titleEl) {
            const name = localizeCollectionName(activeCollectionProfile?.collectionName || activeOwnedCollection?.name, lang);
            titleEl.textContent = activeCollectionProfile
                ? (isEn
                    ? `${activeCollectionProfile.ownerName}'s ${name}`
                    : `${activeCollectionProfile.ownerName} 的「${name}」`)
                : (name || t.collection.title);
        }
        if (addBtn) {
            addBtn.style.display = isReadonlyCollection ? 'none' : '';
        }
        if (manager) {
            this.renderCollectionManager(manager, activeCollectionProfile, activeOwnedCollection);
        }

        container.innerHTML = '';
        if (!isReadonlyCollection) {
            container.innerHTML = `
            <div class="perfume-card add-perfume-card" id="card-add-perfume">
                <div style="font-size: 40px;">+</div>
                <div>${t.collection.record_new}</div>
            </div>`;

            document.getElementById('card-add-perfume').addEventListener('click', () => this.openAddModal());
        }

        const formatNotes = (notes) => {
            if (!notes || notes.length === 0) return "-";
            return notes.map(note => localizeScentName(note, lang)).join(isEn ? ', ' : '、');
        };

        const matchesQuery = (perfume) => {
            if (!q) return true;
            const notes = allPerfumeNotes(perfume.notes);
            const haystack = [
                perfume.name,
                perfume.brand || '',
                ...notes.flatMap(note => [note, localizeScentName(note, 'en'), localizeScentName(note, 'zh')])
            ].join(' ').toLowerCase();
            return haystack.includes(q);
        };

        const visible = activePerfumes.filter(matchesQuery);

        if (visible.length === 0) {
            const msg = activePerfumes.length === 0
                ? (isReadonlyCollection ? (isEn ? 'This public collection is empty.' : '这个公开收藏夹还是空的。') : t.collection.empty)
                : t.collection.empty_search;
            container.appendChild(this.buildEmptyState(msg));
        }

        visible.forEach(perfume => {
            const card = document.createElement('div');
            card.className = 'perfume-card';

            const allNotes = allPerfumeNotes(perfume.notes);
            const profiles = [...new Set(allNotes.map(n => this.getProfile(n)))];
            const primaryNote = allNotes[0];
            const primaryProfile = primaryNote ? this.getProfile(primaryNote) : '其他';
            const accentColor = PROFILE_COLORS[primaryProfile] || PROFILE_COLORS['其他'];
            card.style.setProperty('--card-accent', accentColor);
            card.style.setProperty('--card-tint', `${accentColor}1f`);
            const dots = profiles.map(p => `<span class="note-dot" style="background:${PROFILE_COLORS[p] || PROFILE_COLORS['其他']}" title="${this.escapeHtml(localizeScentName(p, lang))}"></span>`).join('');
            const brandHtml = perfume.brand ? `<div class="perfume-brand">${this.escapeHtml(perfume.brand)}</div>` : '';

            card.innerHTML = `
                ${isReadonlyCollection ? '' : `<div class="card-actions">
                    <span class="edit-btn" data-id="${this.escapeHtml(perfume.id)}" title="${isEn ? 'Edit' : '编辑'}">✎</span>
                    <span class="delete-btn" data-id="${this.escapeHtml(perfume.id)}" title="${isEn ? 'Delete' : '删除'}">×</span>
                </div>`}
                <div class="perfume-name">${this.escapeHtml(perfume.name)}</div>
                ${brandHtml}
                <div class="note-indicators">${dots}</div>
                <div class="perfume-notes">
                    <div class="note-line"><span class="note-label">${t.collection.top}</span> <span>${this.escapeHtml(formatNotes(perfume.notes.top))}</span></div>
                    <div class="note-line"><span class="note-label">${t.collection.middle}</span> <span>${this.escapeHtml(formatNotes(perfume.notes.middle))}</span></div>
                    <div class="note-line"><span class="note-label">${t.collection.base}</span> <span>${this.escapeHtml(formatNotes(perfume.notes.base))}</span></div>
                    ${perfume.notes.unlayered?.length ? `<div class="note-line"><span class="note-label">${t.modal.unlayered_notes}</span> <span>${this.escapeHtml(formatNotes(perfume.notes.unlayered))}</span></div>
                        ${this.unlayeredSourceMarkup(perfume.notes.unlayered, perfume.unlayeredEvidence)}` : ''}
                </div>
            `;
            container.appendChild(card);
        });

        if (!isReadonlyCollection) {
            container.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.deletePerfume(parseInt(e.currentTarget.getAttribute('data-id')));
                });
            });
            container.querySelectorAll('.edit-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openAddModal(parseInt(e.currentTarget.getAttribute('data-id')));
                });
            });
        }
    }

    async recoverPerfumes(sources, label) {
        if (!this.requireLogin()) return;
        const isEn = this.state.currentLang === 'en';
        const perfumes = missingPerfumes(sources, this.getAllOwnedPerfumes());
        if (!perfumes.length) {
            this.showToast(isEn ? 'No new fragrance entries found.' : '没有发现待补入的香氛记录。', 'info');
            return;
        }
        const preview = perfumes.slice(0, 5).map(p => p.name).join('、');
        const account = this.currentUser.email || this.currentUser.displayName;
        if (!confirm(isEn ? `Add ${perfumes.length} fragrance records from ${label} to a private folder for ${account}?\n${preview}`
            : `从「${label}」向 ${account} 的新私密收藏夹补入 ${perfumes.length} 条香氛记录？\n${preview}`)) return;
        const previous = this.getOwnedCollections();
        const activeCollectionId = this.state.activeCollectionId;
        const restored = createCollection({ name: isEn ? 'Recovered fragrances' : '恢复的香氛', perfumes });
        const next = [...previous, restored];
        this.setOwnedCollections(next, { activeCollectionId: restored.id });
        if (await this.persist()) {
            this.showToast(isEn ? 'Recovery saved.' : '已保存恢复的香氛记录。', 'success');
        } else if (this.getOwnedCollections() === next) {
            this.setOwnedCollections(previous, { activeCollectionId });
        }
        this.renderPerfumeList();
    }

    renderCollectionManager(container, activeCollectionProfile, activeOwnedCollection) {
        const lang = this.state.currentLang;
        const isEn = lang === 'en';

        if (activeCollectionProfile) {
            container.innerHTML = `
                <div class="collection-manager-card readonly">
                    <div class="collection-public-head">
                        <div>
                            <div class="collection-public-owner">${this.escapeHtml(activeCollectionProfile.ownerName)}</div>
                            <div class="collection-public-name">${this.escapeHtml(localizeCollectionName(activeCollectionProfile.collectionName, lang))}</div>
                        </div>
                        <div class="collection-public-badges">
                            ${activeCollectionProfile.publicCollectionEnabled ? `<span class="collection-status-chip active">${isEn ? 'Public collection' : '公开收藏夹'}</span>` : ''}
                            ${activeCollectionProfile.publicCardEnabled ? `<span class="collection-status-chip active">${isEn ? 'Public card' : '公开气味名片'}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        const collections = this.getOwnedCollections();
        const cardsReady = !!(activeOwnedCollection?.cardTitle || activeOwnedCollection?.cardQuote);
        const musicReady = !!(activeOwnedCollection?.musicTitle && activeOwnedCollection?.musicUrl);
        const tabs = collections.map((item) => `
            <button class="collection-folder-tab${item.id === this.state.activeCollectionId ? ' active' : ''}" type="button" data-collection-id="${this.escapeHtml(item.id)}">
                <span class="collection-folder-icon">▣</span>
                <span>${this.escapeHtml(localizeCollectionName(item.name, lang))}</span>
            </button>
        `).join('');

        container.innerHTML = `
            <div class="collection-manager-card">
                <div class="collection-folder-row">
                    ${tabs}
                    <button class="btn-secondary collection-small-btn" id="btn-collection-create" type="button">${isEn ? '+ New collection' : '+ 新建收藏夹'}</button>
                    ${this.currentUser ? `<button class="btn-secondary collection-small-btn" id="btn-import-inventory">${isEn ? 'Import inventory' : '导入香氛清单'}</button>
                        <input type="file" id="inventory-file" accept=".md,.json" hidden>` : ''}
                </div>
                <div class="collection-toolbar-row">
                    <div class="collection-toolbar-group">
                        <button class="btn-secondary collection-small-btn" id="btn-collection-rename" type="button">${isEn ? 'Rename' : '重命名'}</button>
                        <button class="btn-secondary collection-small-btn" id="btn-collection-delete" type="button">${isEn ? 'Delete' : '删除'}</button>
                        <button class="btn-secondary collection-small-btn" id="btn-collection-ai" type="button">${isEn ? 'AI name + card + music' : 'AI 命名、卡片与音乐'}</button>
                        <button class="btn-secondary collection-small-btn" id="btn-collection-change-music" type="button">${isEn ? 'Change track' : '换一首'}</button>
                        <button class="btn-secondary collection-small-btn" id="btn-collection-view-card" type="button">${isEn ? 'Open card' : '查看名片'}</button>
                    </div>
                    <div class="collection-toolbar-group">
                        <button class="collection-toggle-btn${activeOwnedCollection?.shareScope && activeOwnedCollection.shareScope !== 'private' ? ' active' : ''}" id="btn-collection-sharing" type="button" aria-haspopup="dialog" ${this.sharingSave?.session === this.collectionSession ? 'disabled' : ''}>${this.getShareScopeButtonLabel(activeOwnedCollection?.shareScope)}</button>
                    </div>
                </div>
                <div class="collection-meta-row">
                    <span class="collection-status-chip">${this.escapeHtml(cardsReady ? (isEn ? 'Card ready' : '已生成专属卡片') : (isEn ? 'Using rule-based card' : '当前使用规则生成卡片'))}</span>
                    ${activeOwnedCollection?.cardTitle ? `<span class="collection-status-chip active">${this.escapeHtml(activeOwnedCollection.cardTitle)}</span>` : ''}
                    ${musicReady ? `<span class="collection-status-chip active">${this.escapeHtml(activeOwnedCollection.musicTitle)}</span>` : ''}
                </div>
            </div>
        `;

        container.querySelectorAll('.collection-folder-tab').forEach((button) => {
            button.addEventListener('click', () => {
                if (this.state.activeCollectionId !== button.dataset.collectionId) this.resetCollectionSearch();
                this.state.activeCollectionId = button.getAttribute('data-collection-id');
                const activeCollection = this.getActiveOwnedCollection();
                this.state.myPerfumes = activeCollection?.perfumes || [];
                if (this.state.currentView === 'card') this.viz.renderCard();
                this.renderPerfumeList();
            });
        });
        document.getElementById('btn-collection-create')?.addEventListener('click', () => this.createCollectionFolder());
        const importButton = container.querySelector('#btn-import-inventory');
        if (importButton) {
            const fileInput = container.querySelector('#inventory-file');
            const session = this.collectionSession;
            const invalid = () => this.showToast(isEn ? 'Could not read the inventory.' : '无法读取清单，请检查文件格式。', 'error');
            importButton.onclick = () => fileInput.click();
            fileInput.onchange = async () => {
                const file = fileInput.files[0];
                if (!file) return;
                try {
                    const data = parseInventory(await file.text());
                    if (this.collectionSession === session) await this.recoverPerfumes([data], file.name);
                } catch { invalid(); }
                fileInput.value = '';
            };
            const addSource = (title, sources) => {
                const button = document.createElement('button');
                button.className = importButton.className;
                button.textContent = title;
                button.onclick = async () => {
                    try { await this.recoverPerfumes(sources(), title); } catch { invalid(); }
                };
                importButton.after(button);
            };
            try {
                if (localStorage.getItem('scent_perfumes') || localStorage.getItem('scent_collections')) {
                    addSource(isEn ? 'Recover browser inventory' : '恢复本浏览器清单', readLocalRecoverySources);
                }
            } catch { /* Browser storage is optional. */ }
            if (this.currentUser.email === DEFAULT_COLLECTION_OWNER_EMAIL &&
                missingPerfumes([DEFAULT_PERFUMES], this.getAllOwnedPerfumes()).length) {
                addSource(isEn ? 'Recover original inventory' : '恢复项目原始清单', () => [DEFAULT_PERFUMES]);
            }
        }
        document.getElementById('btn-collection-rename')?.addEventListener('click', () => this.renameActiveCollection());
        document.getElementById('btn-collection-delete')?.addEventListener('click', () => this.deleteActiveCollection());
        document.getElementById('btn-collection-ai')?.addEventListener('click', (event) => this.generateActiveCollectionIdentity(event.currentTarget));
        document.getElementById('btn-collection-change-music')?.addEventListener('click', (event) => this.refreshActiveCollectionMusic(event.currentTarget));
        document.getElementById('btn-collection-view-card')?.addEventListener('click', () => this.navigate('card'));
        document.getElementById('btn-collection-sharing')?.addEventListener('click', () => this.openCollectionSharing());
    }

    applyMusicPairingToActiveCollection(music) {
        this.updateActiveCollection((item) => ({
            ...item,
            musicId: music.musicId,
            musicTitle: music.musicTitle,
            musicComposer: music.musicComposer,
            musicUrl: music.musicUrl,
            musicProvider: music.musicProvider,
            musicLinkLabel: music.musicLinkLabel,
            musicReason: music.musicReason
        }));
    }

    async createCollectionFolder() {
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to create a collection' : '请先登录再新建收藏夹')) return;
        const suggested = this.getCollectionDefaultName();
        const name = prompt(isEn ? 'Name your new collection' : '给新收藏夹起个名字', suggested);
        if (name === null) return;

        const collection = createCollection({
            name: name.trim() || suggested,
            perfumes: [],
            shareScope: 'private'
        }, undefined, this.getOwnedCollections().length + 1);

        await this.persistCollections(
            [...this.getOwnedCollections(), collection],
            {
                activeCollectionId: collection.id,
                successMessage: isEn ? 'Collection saved to cloud.' : '收藏夹已保存到云端。'
            }
        );
    }

    async renameActiveCollection() {
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to rename a collection' : '请先登录再重命名收藏夹')) return;
        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;

        const nextName = prompt(isEn ? 'Rename collection' : '重命名收藏夹', activeCollection.name);
        if (nextName === null) return;

        const activeId = activeCollection.id;
        const nextCollections = this.getOwnedCollections().map((item) => item.id === activeId
            ? { ...item, name: nextName.trim() || item.name, updatedAt: new Date().toISOString() }
            : item);
        await this.persistCollections(nextCollections, {
            activeCollectionId: activeId,
            successMessage: isEn ? 'Collection name saved to cloud.' : '收藏夹名称已保存到云端。'
        });
    }

    async deleteActiveCollection() {
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to delete a collection' : '请先登录再删除收藏夹')) return;
        const collections = this.getOwnedCollections();
        if (collections.length <= 1) {
            this.showToast(this.state.currentLang === 'en' ? 'Keep at least one collection' : '至少保留一个收藏夹', 'info');
            return;
        }

        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;
        const confirmed = confirm(isEn ? `Delete "${activeCollection.name}"?` : `确定删除「${activeCollection.name}」吗？`);
        if (!confirmed) return;

        const remaining = collections.filter(item => item.id !== activeCollection.id);
        await this.persistCollections(remaining, {
            activeCollectionId: remaining[0]?.id || null,
            successMessage: isEn ? 'Collection deleted from cloud.' : '收藏夹已从云端删除。'
        });
    }

    getShareScopeButtonLabel(scope = 'private') {
        const isEn = this.state.currentLang === 'en';
        if (scope === 'collection') return isEn ? 'Collection shared' : '收藏夹已公开';
        if (scope === 'card') return isEn ? 'Card shared' : '仅名片已分享';
        return isEn ? 'Set sharing' : '设置公开范围';
    }

    getShareScopeDescription(scope = 'private') {
        const isEn = this.state.currentLang === 'en';
        const descriptions = {
            private: isEn ? 'Only you can see this collection.' : '仅自己可见，收藏夹始终保存在你的账户中。',
            card: isEn ? 'Share the scent card and stats. The fragrance list stays private.' : '别人能看到气味名片和统计，看不到完整收藏清单。',
            collection: isEn ? 'Share the scent card and the complete fragrance list.' : '别人能看到气味名片和完整收藏清单。'
        };
        return descriptions[scope] || descriptions.private;
    }

    openCollectionSharing() {
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to change sharing' : '请先登录再设置公开范围')) return;
        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;

        this.sharingDraft = { collectionId: activeCollection.id, scope: activeCollection.shareScope || 'private' };
        this.renderCollectionSharing();
        document.getElementById('sharing-modal').classList.add('active');
    }

    setSharingDraftScope(scope) {
        if (!this.sharingDraft || !['private', 'card', 'collection'].includes(scope)) return;
        this.sharingDraft.scope = scope;
        this.renderCollectionSharing();
    }

    renderCollectionSharing() {
        if (!this.sharingDraft) return;
        const isEn = this.state.currentLang === 'en';
        const collection = this.getOwnedCollections().find(item => item.id === this.sharingDraft.collectionId);
        if (!collection) return;
        const scope = this.sharingDraft.scope;
        const copy = isEn ? {
            intro: 'Your collection is always saved to your account. A public copy is created only after you confirm publishing.',
            label: 'Sharing',
            private: { title: 'Private', description: 'Only you can see it. The collection still syncs to your account.' },
            card: { title: 'Scent card only', description: 'Share the scent card, stats and note relationships without the full fragrance list.' },
            collection: { title: 'Card and collection', description: 'Others can also open the complete fragrance list.' },
            cancel: 'Cancel',
            save: 'Save as private',
            publish: 'Confirm and publish'
        } : {
            intro: '收藏内容始终保存在你的账户中。确认发布后，才会生成其他人可见的社区副本。',
            label: '正在设置',
            private: { title: '私密', description: '仅自己可见，收藏夹仍会同步到你的账户。' },
            card: { title: '仅分享气味名片', description: '展示名片、香味统计和气味关系，不公开完整收藏清单。' },
            collection: { title: '分享名片和收藏夹', description: '其他人还可以查看完整收藏清单。' },
            cancel: '取消',
            save: '确认设为私密',
            publish: '确认发布'
        };

        document.getElementById('sharing-collection-name').textContent = localizeCollectionName(collection.name, this.state.currentLang);
        document.getElementById('sharing-modal-title').textContent = isEn ? 'Set sharing scope' : '设置公开范围';
        document.getElementById('sharing-intro').textContent = copy.intro;
        document.getElementById('sharing-collection-label').textContent = copy.label;
        document.getElementById('btn-sharing-cancel').textContent = copy.cancel;
        document.querySelectorAll('[data-share-scope]').forEach(option => {
            const optionScope = option.getAttribute('data-share-scope');
            const selected = optionScope === scope;
            option.classList.toggle('selected', selected);
            option.setAttribute('aria-checked', String(selected));
            option.querySelector('.sharing-option-title').textContent = copy[optionScope].title;
            option.querySelector('.sharing-option-description').textContent = copy[optionScope].description;
            const input = option.querySelector('input');
            if (input) input.checked = selected;
        });
        document.getElementById('sharing-preview').textContent = this.getShareScopeDescription(scope);
        const warning = document.getElementById('sharing-community-warning');
        warning.hidden = this.communityVisible || scope === 'private';
        warning.textContent = isEn
            ? 'Your community profile is hidden. Publishing will turn on community visibility.'
            : '你的社区主页目前隐藏。确认发布时会同时开启社区可见性。';
        const confirmButton = document.getElementById('btn-confirm-sharing');
        confirmButton.textContent = scope === 'private'
            ? copy.save
            : copy.publish;
        confirmButton.disabled = !!this.sharingSave;
    }

    async confirmCollectionSharing() {
        if (!this.sharingDraft || this.sharingSave) return;
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to change sharing' : '请先登录再设置公开范围')) return;
        const collection = this.getOwnedCollections().find(item => item.id === this.sharingDraft.collectionId);
        if (!collection) return;

        const scope = this.sharingDraft.scope;
        const collections = this.getOwnedCollections().map(item => item.id === collection.id ? {
            ...item,
            shareScope: scope,
            publicCollectionEnabled: scope === 'collection',
            publicCardEnabled: scope === 'card' || scope === 'collection',
            updatedAt: new Date().toISOString()
        } : item);
        const communityVisible = scope === 'private' ? this.communityVisible : true;
        const save = { session: this.collectionSession };
        this.sharingSave = save;
        const confirmButton = document.getElementById('btn-confirm-sharing');
        const buttonFeedback = beginButtonFeedback(confirmButton, {
            loadingLabel: isEn ? 'Saving…' : '保存中…',
            successLabel: isEn ? 'Saved' : '已保存'
        });
        if (!buttonFeedback) {
            this.sharingSave = null;
            return;
        }

        const saved = await this.persist(collections, { communityVisible, syncPublic: true });
        if (save.session !== this.collectionSession) {
            buttonFeedback.restore();
            return;
        }
        if (this.sharingSave === save) this.sharingSave = null;
        if (!saved) {
            buttonFeedback.error(isEn ? 'Retry' : '请重试');
            window.setTimeout(() => this.renderCollectionSharing(), 1800);
            return;
        }

        this.communityVisible = communityVisible;
        this.auth.communityVisible = communityVisible;
        if (this.auth.profileDraft?.uid === this.currentUser?.uid) {
            this.auth.profileDraft.communityVisible = communityVisible;
        }
        this.setOwnedCollections(collections, { activeCollectionId: collection.id });
        this.sharingDraft = null;
        buttonFeedback.success(isEn ? 'Saved' : '已保存');
        document.getElementById('sharing-modal').classList.remove('active');
        this.renderPerfumeList();
        if (this.state.currentView === 'social') this.renderSocial();
        this.showToast(scope === 'private'
            ? (isEn ? 'Saved privately. It is still stored in your account.' : '已设为私密，数据仍保存在你的账户中。')
            : (isEn ? 'Published in Scent Soulmates' : '成功发布，可在「气味相投」查看。'), 'success');
    }

    async generateActiveCollectionIdentity(triggerButton = null) {
        const isEn = this.state.currentLang === 'en';
        if (this._identityPending) return;
        if (!this.requireLogin(isEn ? 'Please sign in to use AI naming' : '请先登录再使用 AI 命名')) return;
        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;

        if (!activeCollection.perfumes || activeCollection.perfumes.length === 0) {
            this.showToast(isEn ? 'Add a fragrance before using AI naming' : '先往收藏夹里添加香水或香氛，再生成 AI 名称', 'info');
            return;
        }

        const buttonFeedback = beginButtonFeedback(triggerButton || document.getElementById('btn-collection-ai'), {
            loadingLabel: isEn ? 'Generating…' : '生成中…',
            successLabel: isEn ? 'Generated' : '已生成'
        });
        if (!buttonFeedback) return;
        this._identityPending = true;
        this.showToast(isEn ? 'Generating collection identity and soundtrack...' : '正在生成收藏夹名字、气味名片与古典音乐...', 'info');
        const session = this.collectionSession;
        try {
            const identity = await generateCollectionIdentity(activeCollection, this.state.currentLang);
            if (session !== this.collectionSession || this.getActiveOwnedCollection() !== activeCollection) {
                buttonFeedback.restore();
                return;
            }
            this.updateActiveCollection((item) => ({
                ...item,
                name: identity.name,
                cardTitle: identity.cardTitle,
                cardQuote: identity.cardQuote,
                musicId: identity.musicId,
                musicTitle: identity.musicTitle,
                musicComposer: identity.musicComposer,
                musicUrl: identity.musicUrl,
                musicProvider: identity.musicProvider,
                musicLinkLabel: identity.musicLinkLabel,
                musicReason: identity.musicReason
            }));
            this.renderPerfumeList();
            if (this.state.currentView === 'card') this.viz.renderCard();
            if (!await this.persist()) {
                buttonFeedback.error(isEn ? 'Retry' : '请重试');
                return;
            }
            this.showToast(identity.source === 'ai'
                ? (isEn ? 'AI identity and music generated' : '已生成 AI 收藏夹名、气味名片与古典音乐')
                : (isEn ? 'Using fallback identity and music' : 'AI 不可用，已使用回退文案与音乐'), 'success');
            buttonFeedback.success(isEn ? 'Generated' : '已生成');
        } catch (error) {
            if (session !== this.collectionSession || this.getActiveOwnedCollection() !== activeCollection) {
                buttonFeedback.restore();
                return;
            }
            this.showToast(isEn ? 'AI request failed, using fallback identity and music' : 'AI 请求失败，已使用回退文案与音乐', 'info');
            const identity = buildFallbackIdentity(activeCollection, this.state.currentLang);
            this.updateActiveCollection((item) => ({
                ...item,
                name: identity.name,
                cardTitle: identity.cardTitle,
                cardQuote: identity.cardQuote,
                musicId: identity.musicId,
                musicTitle: identity.musicTitle,
                musicComposer: identity.musicComposer,
                musicUrl: identity.musicUrl,
                musicProvider: identity.musicProvider,
                musicLinkLabel: identity.musicLinkLabel,
                musicReason: identity.musicReason
            }));
            this.renderPerfumeList();
            if (this.state.currentView === 'card') this.viz.renderCard();
            if (!await this.persist()) {
                buttonFeedback.error(isEn ? 'Retry' : '请重试');
                return;
            }
            buttonFeedback.success(isEn ? 'Generated' : '已生成');
        } finally {
            this._identityPending = false;
        }
    }

    async refreshActiveCollectionMusic(triggerButton = null) {
        if (this.state.currentView === 'card' && this.getActiveCardProfile()) return;
        const isEn = this.state.currentLang === 'en';
        if (this._musicRefreshPending) return;
        if (!this.requireLogin(isEn ? 'Please sign in to refresh music' : '请先登录再更换音乐')) return;

        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;
        const t = this.getTranslation().toast;

        if (!activeCollection.perfumes || activeCollection.perfumes.length === 0) {
            this.showToast(t.music_need_perfumes, 'info');
            return;
        }

        const buttonFeedback = beginButtonFeedback(triggerButton, {
            loadingLabel: isEn ? 'Matching…' : '匹配中…',
            successLabel: isEn ? 'Updated' : '已更新'
        });
        if (!buttonFeedback) return;
        this._musicRefreshPending = true;
        this.showToast(t.music_generating, 'info');
        const session = this.collectionSession;
        try {
            const music = await generateCollectionMusicPairing(
                activeCollection,
                activeCollection.musicId || '',
                this.state.currentLang
            );

            if (session !== this.collectionSession || this.getActiveOwnedCollection() !== activeCollection) {
                buttonFeedback.restore();
                return;
            }
            this.applyMusicPairingToActiveCollection(music);
            this.renderPerfumeList();
            if (this.state.currentView === 'card') this.viz.renderCard();
            if (!await this.persist()) {
                buttonFeedback.error(isEn ? 'Retry' : '请重试');
                return;
            }
            this.showToast(music.source === 'ai' ? t.music_updated : t.music_fallback, 'success');
            buttonFeedback.success(isEn ? 'Updated' : '已更新');
        } catch (error) {
            buttonFeedback.error(isEn ? 'Retry' : '请重试');
            this.showToast(t.music_failed || (isEn ? 'Could not update music. Please retry.' : '更换音乐失败，请重试。'), 'error');
        } finally {
            this._musicRefreshPending = false;
        }
    }

    async deletePerfume(id) {
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to delete a fragrance entry' : '请先登录再删除香氛记录')) return;
        const t = this.getTranslation();
        if (!confirm(t.collection.delete_confirm)) return;
        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;
        const nextPerfumes = activeCollection.perfumes.filter(p => p.id !== id);
        const nextCollections = this.getOwnedCollections().map((item) => item.id === activeCollection.id
            ? { ...item, perfumes: nextPerfumes, updatedAt: new Date().toISOString() }
            : item);
        await this.persistCollections(nextCollections, {
            activeCollectionId: activeCollection.id,
            successMessage: t.toast.deleted
        });
    }

    openAddModal(id = null) {
        const isEn = this.state.currentLang === 'en';
        if (!this.requireLogin(isEn ? 'Please sign in to add a fragrance' : '请先登录再添加香水或香氛')) return;
        const t = this.getTranslation();
        this.perfumeForm?.imageController?.abort();
        this.perfumeForm = {};
        this.aiLookupRequest?.restore();
        this.aiLookupRequest = null;
        document.getElementById('add-modal').classList.add('active');
        document.getElementById('smart-input-text').value = '';
        document.getElementById('image-input').value = '';
        const preview = document.getElementById('image-preview');
        preview.replaceChildren();
        preview.hidden = true;
        this.setImageNotesStatus('image_hint');
        this.state.editingId = id;

        document.querySelector('.tab-btn[data-tab="manual"]').click();
        document.querySelector('.perfume-modal-body').scrollTop = 0;

        const titleEl = document.getElementById('modal-title');
        const perfume = id ? this.state.myPerfumes.find(p => p.id === id) : null;
        if (id) {
            titleEl.textContent = t.modal.edit_perfume;
            document.getElementById('input-perfume-name').value = perfume.name;
            document.getElementById('input-perfume-brand').value = perfume.brand || '';
        } else {
            titleEl.textContent = t.modal.add_perfume;
            document.getElementById('input-perfume-name').value = '';
            document.getElementById('input-perfume-brand').value = '';
        }
        this.perfumeForm.unlayeredEvidence = perfume?.unlayeredEvidence;
        this.setManualNotes(perfume?.notes);
    }

    isCurrentPerfumeForm(form) {
        return this.perfumeForm === form && document.getElementById('add-modal').classList.contains('active');
    }

    async savePerfume() {
        const saveButton = document.getElementById('btn-save-perfume');
        if (this._perfumeSavePending || saveButton.disabled || !this.requireLogin()) return;
        const t = this.getTranslation();
        const name = document.getElementById('input-perfume-name').value.trim();
        if (!name) return this.showToast(t.toast.need_name, 'error');

        const notes = this.getManualNotes();

        if (!allPerfumeNotes(notes).length) {
            return this.showToast(t.toast.need_notes, 'error');
        }

        const brand = document.getElementById('input-perfume-brand').value.trim();
        const evidence = unlayeredEvidence(notes.unlayered, this.perfumeForm.unlayeredEvidence);
        const record = { name, brand, notes, unlayeredEvidence: evidence };

        const editing = this.state.editingId;
        const activeCollection = this.getActiveOwnedCollection();
        if (!activeCollection) return;
        const nextPerfumes = editing
            ? activeCollection.perfumes.map((perfume) => perfume.id === editing
                ? { ...perfume, ...record }
                : perfume)
            : [...activeCollection.perfumes, { id: Date.now(), ...record }];
        const nextCollections = this.getOwnedCollections().map((item) => item.id === activeCollection.id
            ? { ...item, perfumes: nextPerfumes, updatedAt: new Date().toISOString() }
            : item);

        const buttonFeedback = beginButtonFeedback(saveButton, {
            loadingLabel: this.state.currentLang === 'en' ? 'Saving…' : '保存中…',
            successLabel: editing ? t.toast.updated : t.toast.saved
        });
        if (!buttonFeedback) return;
        this._perfumeSavePending = true;
        try {
            if (!await this.persistCollections(nextCollections, { activeCollectionId: activeCollection.id })) {
                buttonFeedback.error(this.state.currentLang === 'en' ? 'Retry' : '请重试');
                return;
            }
            this.state.editingId = null;
            this.renderPerfumeList();
            this.perfumeForm?.imageController?.abort();
            document.getElementById('add-modal').classList.remove('active');
            this.showToast(editing ? t.toast.updated : t.toast.saved, 'success');
            buttonFeedback.success(editing ? t.toast.updated : t.toast.saved);
        } finally {
            this._perfumeSavePending = false;
        }
    }

    // --- Smart Inputs ---
    setImageNotesStatus(key) {
        const status = document.getElementById('image-notes-status');
        status.dataset.i18n = `smart.${key}`;
        status.textContent = this.getTranslation().smart[key];
    }

    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        event.target.value = '';
        const form = this.perfumeForm;
        if (!this.isCurrentPerfumeForm(form)) return;
        form.imageController?.abort();
        const controller = new AbortController();
        form.imageController = controller;
        const active = () => !controller.signal.aborted && this.isCurrentPerfumeForm(form);
        const input = document.getElementById('smart-input-text');
        const currentText = input.value.trimEnd();
        if (form.imageText && (currentText === form.imageText || currentText.endsWith('\n' + form.imageText))) {
            input.value = currentText.slice(0, -form.imageText.length).trimEnd();
        }
        form.imageText = '';

        const previewHost = document.getElementById('image-preview');
        const preview = document.createElement('img');
        const url = URL.createObjectURL(file);
        const release = () => URL.revokeObjectURL(url);
        preview.onload = release;
        preview.onerror = () => {
            release();
            if (active()) previewHost.hidden = true;
        };
        preview.src = url;
        preview.alt = '';
        previewHost.replaceChildren(preview);
        previewHost.hidden = false;
        this.setImageNotesStatus('scanning');
        try {
            const { readImageNotes } = await import('./image-notes.js');
            if (!active()) return;
            const text = await readImageNotes(file, { language: this.state.currentLang, signal: controller.signal });
            if (!active()) return;
            if (!text) {
                this.setImageNotesStatus('no_text');
                return;
            }
            input.value = [input.value.trimEnd(), text].filter(Boolean).join('\n');
            form.imageText = text;
            this.setImageNotesStatus('review');
        } catch {
            if (active()) this.setImageNotesStatus('failed');
        }
    }

    applyAiCorrections(originalName, originalBrand, canonicalName, canonicalBrand) {
        const isEn = this.state.currentLang === 'en';
        const labelName = isEn ? 'fragrance name' : '香氛名称';
        const labelBrand = isEn ? 'brand' : '品牌';
        const corrections = [];
        const shouldReplace = (orig, canonical) => {
            if (!canonical) return false;
            const normalize = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
            const a = normalize(orig);
            const b = normalize(canonical);
            return a !== b;
        };
        if (shouldReplace(originalName, canonicalName)) {
            document.getElementById('input-perfume-name').value = canonicalName;
            corrections.push(labelName);
        }
        if (shouldReplace(originalBrand, canonicalBrand)) {
            document.getElementById('input-perfume-brand').value = canonicalBrand;
            corrections.push(labelBrand);
        }
        return corrections;
    }

    clearManualNotes() {
        const t = this.getTranslation().modal;
        this.perfumeForm.unlayeredEvidence = [];
        this.setManualNotes();
        this.showToast(t.notes_cleared || 'cleared', 'info');
    }

    async runAiLookupNotes() {
        const t = this.getTranslation().modal;
        const name = document.getElementById('input-perfume-name').value.trim();
        const brand = document.getElementById('input-perfume-brand').value.trim();
        if (!name) {
            this.showToast(t.ai_lookup_need_input, 'error');
            return;
        }
        if (this.aiLookupRequest) return;
        const btn = document.getElementById('btn-ai-lookup-notes');
        const successLabel = this.state.currentLang === 'en' ? 'Recognized' : '已识别';
        const buttonFeedback = beginButtonFeedback(btn, {
            loadingLabel: t.ai_lookup_loading,
            successLabel
        });
        if (!buttonFeedback) return;
        const form = this.perfumeForm;
        this.aiLookupRequest = buttonFeedback;
        const active = () => this.aiLookupRequest === buttonFeedback && this.isCurrentPerfumeForm(form)
            && document.getElementById('input-perfume-name').value.trim() === name
            && document.getElementById('input-perfume-brand').value.trim() === brand;
        try {
            const result = await lookupPerfumeNotes(name, brand, this.state.currentLang);
            if (!active()) return;
            const published = result.community?.notes.published
                || result.published.map(note => ({ note, sources: result.citations }));
            const directlyFilled = this.fillUnlayeredNotes(published);
            const hasLayers = NOTE_LAYERS.some(layer => (result.community?.notes[layer] || result[layer]).length);
            if (directlyFilled && !hasLayers) {
                buttonFeedback.success(successLabel);
                this.showToast(t.ai_unlayered_filled, 'success');
                return;
            }
            if (!hasLayers && !result.references.length && !(result.summary && result.citations.length)) {
                this.showToast(t.ai_lookup_no_match, 'info');
                buttonFeedback.error(this.state.currentLang === 'en' ? 'No result' : '未识别');
                return;
            }
            this.showAiLookupPreview({ originalName: name, originalBrand: brand, result });
            buttonFeedback.success(successLabel);
        } catch (error) {
            if (!active()) return;
            console.error('[ai-lookup] failed', error);
            this.showToast(t.ai_lookup_failed, 'error');
            buttonFeedback.error(this.state.currentLang === 'en' ? 'Retry' : '请重试');
        } finally {
            if (this.aiLookupRequest === buttonFeedback) {
                if (!active()) buttonFeedback.restore();
                this.aiLookupRequest = null;
            }
        }
    }

    fillUnlayeredNotes(published) {
        const found = unlayeredEvidence(published.map(entry => entry.note), published);
        if (!found.length) return false;

        const manual = this.getManualNotes();
        manual.unlayered = [...new Set([...manual.unlayered, ...found.map(entry => entry.note)])];
        this.perfumeForm.unlayeredEvidence = unlayeredEvidence(manual.unlayered,
            [...(this.perfumeForm.unlayeredEvidence || []), ...found]);
        this.setManualNotes(manual);
        document.querySelector('.tab-btn[data-tab="manual"]').click();
        return true;
    }

    unlayeredSourceMarkup(notes, evidence) {
        const urls = [...new Set(unlayeredEvidence(notes, evidence).flatMap(entry => entry.sources))];
        if (!urls.length) return '';
        const t = this.getTranslation().modal;
        const links = urls.map(url => {
            const site = new URL(url).hostname.replace(/^www\./, '');
            return `<a href="${this.escapeHtml(url)}" target="_blank" rel="noreferrer noopener">${this.escapeHtml(t.ai_community_sites[site] || site)}</a>`;
        });
        return `<div class="ai-preview-citations"><span class="ai-preview-citations-title">${this.escapeHtml(t.ai_preview_citations)}</span>${links.join('')}</div>`;
    }

    renderUnlayeredSources(notes) {
        const el = document.getElementById('unlayered-note-sources');
        el.innerHTML = this.unlayeredSourceMarkup(notes, this.perfumeForm.unlayeredEvidence);
        el.hidden = !el.innerHTML;
    }

    showAiLookupPreview({ originalName, originalBrand, result }) {
        const t = this.getTranslation().modal;
        const isEn = this.state.currentLang === 'en';
        const modal = document.getElementById('ai-lookup-preview-modal');
        if (!modal) return;

        const confidenceEl = document.getElementById('ai-preview-confidence');
        const summaryEl = document.getElementById('ai-preview-summary');
        const notesEl = document.getElementById('ai-preview-notes');

        const community = result.community;
        const singleSource = community && result.confidence === 'low';
        const hasLayers = NOTE_LAYERS.some(layer => (community?.notes[layer] || result[layer]).length);
        const apply = document.getElementById('btn-ai-preview-apply');
        apply.hidden = !hasLayers;
        apply.disabled = !hasLayers;
        apply.textContent = community ? t.ai_community_apply : t.ai_preview_apply;
        const confLabelKey = `confidence_${result.confidence || 'medium'}`;
        confidenceEl.className = `ai-preview-confidence ${result.confidence || 'medium'}`;
        confidenceEl.textContent = community ? (singleSource ? t.ai_community_single_label : t.ai_community_label)
            : t[confLabelKey] || result.confidence;

        const headline = community ? [originalBrand, originalName].filter(Boolean).join(' · ')
            : [result.brandCanonical, result.nameCanonical].filter(Boolean).join(' · ');
        const summaryPieces = [];
        if (headline) summaryPieces.push(headline);
        if (result.summary) summaryPieces.push(result.summary);
        if (community) {
            const summary = singleSource ? t.ai_community_single_summary : t.ai_community_summary;
            summaryPieces.push(summary.replace('{0}', community.edition));
        }
        else if (!result.citations.length && result.references.length) summaryPieces.push(t.ai_preview_references_only);
        summaryEl.textContent = summaryPieces.join(isEn ? ' — ' : ' — ') || (isEn ? '(no summary)' : '（无说明）');

        const communityURLs = [...new Set(NOTE_LAYERS.flatMap(layer =>
            community?.notes[layer].flatMap(note => note.sources) || []))];
        const renderLayer = (labelKey, layer) => {
            const list = community ? community.notes[layer] : result[layer].map(note => ({ note }));
            const items = list && list.length
                ? list.map(({ note, sources }) => {
                    const name = this.escapeHtml(localizeScentName(note, this.state.currentLang));
                    const numbers = sources?.map(url => communityURLs.indexOf(url) + 1).join(', ');
                    return numbers ? `${name} <small>[${numbers}]</small>` : name;
                }).join(' · ')
                : `<span class="ai-preview-note-empty">${isEn ? '(empty)' : '（无）'}</span>`;
            return `<div class="ai-preview-note-row"><span class="ai-preview-note-label">${this.escapeHtml(t[labelKey] || labelKey)}</span><span class="ai-preview-note-list">${items}</span></div>`;
        };
        notesEl.hidden = !hasLayers;
        notesEl.innerHTML = hasLayers
            ? renderLayer('top_notes', 'top') + renderLayer('middle_notes', 'middle') + renderLayer('base_notes', 'base')
            : '';

        const renderLinks = (elementId, title, sources) => {
            const container = document.getElementById(elementId);
            const links = sources.map(({ url, category, number }) => {
                try {
                    const u = new URL(url);
                    const site = u.hostname.replace(/^www\./, '');
                    const label = number ? `[${number}] ${t.ai_community_sites[site] || site}`
                        : [t.ai_reference_types[category], site].filter(Boolean).join(' · ');
                    return `<a href="${this.escapeHtml(url)}" target="_blank" rel="noreferrer noopener">${this.escapeHtml(label)}</a>`;
                } catch {
                    return '';
                }
            }).filter(Boolean).join('');
            container.innerHTML = links ? `<span class="ai-preview-citations-title">${this.escapeHtml(title)}</span>${links}` : '';
            container.hidden = !links;
        };
        renderLinks('ai-preview-citations', t.ai_preview_citations, result.citations.map(url => ({ url })));
        renderLinks('ai-preview-community-sources', t.ai_community_sources, communityURLs.map((url, i) => ({ url, number: i + 1 })));
        renderLinks('ai-preview-references', t.ai_preview_references, result.references.filter(link => !communityURLs.includes(link.url)));

        modal.classList.add('active');
        this.bindAiPreviewOnce();
        this._pendingAiLookup = { originalName, originalBrand, result };
    }

    bindAiPreviewOnce() {
        if (this._aiPreviewBound) return;
        this._aiPreviewBound = true;
        document.getElementById('btn-ai-preview-cancel')?.addEventListener('click', () => {
            document.getElementById('ai-lookup-preview-modal').classList.remove('active');
            this._pendingAiLookup = null;
        });
        document.getElementById('btn-ai-preview-apply')?.addEventListener('click', () => this.applyPendingAiLookup());
        const modal = document.getElementById('ai-lookup-preview-modal');
        modal?.querySelector('.modal-close')?.addEventListener('click', () => {
            modal.classList.remove('active');
            this._pendingAiLookup = null;
        });
    }

    applyPendingAiLookup() {
        const pending = this._pendingAiLookup;
        if (!pending) return;
        const t = this.getTranslation().modal;
        const { originalName, originalBrand, result } = pending;
        const community = result.community;
        const notes = community ? Object.fromEntries(NOTE_LAYERS.map(layer =>
            [layer, community.notes[layer].map(({ note }) => note)])) : result;
        const total = NOTE_LAYERS.reduce((count, layer) => count + notes[layer].length, 0);
        if (!total) return;
        const manual = this.getManualNotes();
        for (const layer of NOTE_LAYERS) {
            manual[layer] = community ? [...new Set([...manual[layer], ...notes[layer]])] : notes[layer];
        }
        this.setManualNotes(manual);
        document.querySelector('.tab-btn[data-tab="manual"]').click();
        const corrections = community ? []
            : this.applyAiCorrections(originalName, originalBrand, result.nameCanonical, result.brandCanonical);
        document.getElementById('ai-lookup-preview-modal').classList.remove('active');
        this._pendingAiLookup = null;
        this.showToast(community ? t.ai_community_applied : (t.ai_lookup_success || 'Filled {0}').replace('{0}', String(total)), 'success');
        if (corrections.length) {
            const isEn = this.state.currentLang === 'en';
            const note = isEn
                ? `Auto-corrected ${corrections.join(' & ')}.`
                : `已自动修正${corrections.join('与')}。`;
            this.showToast(note, 'info');
        }
    }

    parseSmartInput() {
        const t = this.getTranslation().toast;
        const text = document.getElementById('smart-input-text').value;
        if (!text.trim()) return;
        const parsed = Object.entries(parseScentNotes(text));
        if (parsed.some(([, notes]) => notes.size > 0)) {
            const merged = this.getManualNotes();
            for (const [layer, notes] of parsed) {
                merged[layer] = new Set([...merged[layer], ...notes]);
            }
            this.showToast(this.getTranslation().smart.parsed, 'success');
            this.setManualNotes(merged);
            document.querySelector('.tab-btn[data-tab="manual"]').click();
        } else {
            this.showToast(t.not_found, 'error');
        }
    }

    setManualNotes(notes = {}) {
        this.perfumeForm.noteSources = notes;
        for (const layer of NOTE_FIELDS) {
            document.getElementById(`manual-notes-${layer}`).value =
                formatManualNotes(notes[layer] || [], this.state.currentLang);
        }
        this.renderUnlayeredSources(notes.unlayered);
    }

    getManualNotes() {
        const { noteSources } = this.perfumeForm;
        return Object.fromEntries(NOTE_FIELDS.map(layer => {
            const { value } = document.getElementById(`manual-notes-${layer}`);
            const notes = parseManualNotes(value, noteSources[layer] || [], this.state.currentLang);
            return [layer, [...notes]];
        }));
    }

    processNetworkData() {
        const publicNetwork = this.state.cardProfile?.publicCardNetwork;
        if (publicNetwork && Array.isArray(publicNetwork.nodes)) {
            return {
                nodes: publicNetwork.nodes.map(node => ({
                    ...node,
                    group: node.group || this.getProfile(node.id)
                })),
                links: (publicNetwork.links || []).map(link => ({ ...link }))
            };
        }

        const perfumes = this.getActiveCardPerfumes();
        const nodeCounts = {};
        const linkCounts = {};
        const scentToProfile = {};

        perfumes.forEach(p => {
            const allNotes = allPerfumeNotes(p.notes);
            const uniqueNotes = [...new Set(allNotes)];

            uniqueNotes.forEach(note => {
                nodeCounts[note] = (nodeCounts[note] || 0) + 1;
                if (!scentToProfile[note]) {
                    const entry = ALL_INGREDIENTS.find(x => x.name === note);
                    scentToProfile[note] = entry ? entry.profile : "其他";
                }
            });

            for (let i = 0; i < uniqueNotes.length; i++) {
                for (let j = i + 1; j < uniqueNotes.length; j++) {
                    const n1 = uniqueNotes[i];
                    const n2 = uniqueNotes[j];
                    const key = [n1, n2].sort().join("-");
                    linkCounts[key] = (linkCounts[key] || 0) + 1;
                }
            }
        });

        const nodes = Object.entries(nodeCounts).map(([id, count]) => ({ id, count, group: scentToProfile[id] }));
        const links = Object.entries(linkCounts).map(([key, value]) => {
            const [source, target] = key.split("-");
            return { source, target, value };
        });

        return { nodes, links };
    }

    getActiveCollectionProfile() {
        return this.state.collectionProfile;
    }

    getActiveCollectionPerfumes() {
        return this.state.collectionProfile ? (this.state.collectionProfile.publicCollectionPerfumes || []) : (this.getActiveOwnedCollection()?.perfumes || []);
    }

    getActiveCardProfile() {
        return this.state.cardProfile;
    }

    getActiveCardPerfumes() {
        return this.state.cardProfile
            ? (this.state.cardProfile.publicCollectionPerfumes || [])
            : (this.getActiveOwnedCollection()?.perfumes || []);
    }

    getCurrentCardCollectionMeta() {
        return this.state.cardProfile || this.getActiveOwnedCollection();
    }

    openPublicCollection(user) {
        this.resetCollectionSearch();
        this.state.collectionProfile = user;
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        document.getElementById('view-collection').classList.add('active');
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const navItem = document.querySelector(`.nav-item[data-view="collection"]`);
        if (navItem) navItem.classList.add('active');
        this.state.currentView = 'collection';
        this.renderPerfumeList();
    }

    resetCollectionSearch() {
        this.state.searchQuery = '';
        document.getElementById('collection-search').value = '';
    }

    openSocialCard(user) {
        this.state.cardProfile = user;
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        document.getElementById('view-card').classList.add('active');
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const navItem = document.querySelector(`.nav-item[data-view="card"]`);
        if (navItem) navItem.classList.add('active');
        this.state.currentView = 'card';
        this.viz.renderCard();
        this.renderCardSocial();
    }

    bindCardSocialOnce() {
        if (this._cardSocialBound) return;
        this._cardSocialBound = true;
        document.getElementById('btn-card-like')?.addEventListener('click', () => this.handleCardLike());
        document.getElementById('card-comment-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCardCommentSubmit();
        });
    }

    async renderCardSocial() {
        const requestId = (this._cardSocialRequestId || 0) + 1;
        this._cardSocialRequestId = requestId;
        this.bindCardSocialOnce();
        const block = document.getElementById('card-social');
        const profile = this.state.cardProfile;
        if (!block) return;
        if (!profile || !profile.uid || !profile.collectionId) {
            block.hidden = true;
            return;
        }
        block.hidden = false;
        const t = this.getTranslation().social_card;
        const likeBtn = document.getElementById('btn-card-like');
        const likeCount = document.getElementById('card-like-count');
        const likeHint = document.getElementById('card-like-hint');
        const commentsList = document.getElementById('card-comments-list');
        const commentsCount = document.getElementById('card-comments-count');
        const commentInput = document.getElementById('card-comment-input');
        const commentSubmit = document.getElementById('btn-card-comment-submit');
        const commentHint = document.getElementById('card-comment-hint');

        const verified = !!this.currentUser?.emailVerified;
        const signedIn = !!this.currentUser;
        likeBtn.disabled = !verified;
        commentSubmit.disabled = !verified;
        commentInput.disabled = !verified;
        likeHint.style.display = verified ? 'none' : 'inline';
        commentHint.style.display = verified ? 'none' : 'inline';
        if (!signedIn) {
            likeHint.textContent = t.like_hint;
            commentHint.textContent = t.comment_hint;
        } else if (!verified) {
            likeHint.textContent = t.like_need_verify;
            commentHint.textContent = t.comment_need_verify;
        }

        const currentUid = this.currentUser?.uid || null;
        const isCurrentRequest = () => requestId === this._cardSocialRequestId &&
            this.state.cardProfile === profile && (this.currentUser?.uid || null) === currentUid;
        const isEn = this.state.currentLang === 'en';
        commentsCount.textContent = '…';
        commentsList.textContent = isEn ? 'Loading comments…' : '正在加载留言…';
        likeCount.textContent = '…';
        likeBtn.removeAttribute('aria-pressed');
        const [likeState, commentResult] = await Promise.allSettled([
            loadCardLikes(profile.uid, profile.collectionId, currentUid),
            loadCardComments(profile.uid, profile.collectionId, currentUid)
        ]);
        if (!isCurrentRequest()) return;
        if (likeState.status === 'fulfilled') {
            likeCount.textContent = String(likeState.value.count || 0);
            likeBtn.setAttribute('aria-pressed', likeState.value.likedByMe ? 'true' : 'false');
        } else {
            likeCount.textContent = '—';
        }
        if (commentResult.status === 'rejected') {
            commentsCount.textContent = '—';
            commentsList.textContent = isEn ? 'Comments could not load. ' : '留言加载失败。';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'btn-secondary';
            retry.textContent = isEn ? 'Retry' : '重试';
            retry.addEventListener('click', () => this.renderCardSocial());
            commentsList.appendChild(retry);
            return;
        }
        const comments = commentResult.value;
        commentsCount.textContent = String(comments.length || 0);
        if (comments.length === 0) {
            commentsList.innerHTML = `<div class="card-comments-empty">${this.escapeHtml(t.comments_empty)}</div>`;
        } else {
            commentsList.innerHTML = comments.map(c => this.renderCommentItem(c, t)).join('');
            commentsList.querySelectorAll('[data-comment-action]').forEach(btn => {
                btn.addEventListener('click', () => this.handleCommentAction(btn.dataset.commentAction, btn.dataset.commentId));
            });
        }
    }

    renderCommentItem(comment, t) {
        const isEn = this.state.currentLang === 'en';
        const time = new Date(comment.createdAt);
        const timeText = time.toLocaleString(isEn ? 'en-US' : 'zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const actions = [];
        if (this.currentUser?.emailVerified && !comment.isAuthor && !comment.reportedByMe) {
            actions.push(`<button type="button" data-comment-action="report" data-comment-id="${this.escapeHtml(comment.id)}">${this.escapeHtml(t.comment_report)}</button>`);
        }
        if (comment.isAuthor) {
            actions.push(`<button type="button" data-comment-action="delete" data-comment-id="${this.escapeHtml(comment.id)}">${this.escapeHtml(t.comment_delete)}</button>`);
        }
        const hiddenTag = comment.isHidden ? `<div class="card-comment-hidden-tag">${this.escapeHtml(t.comment_hidden_tag)}</div>` : '';
        return `
            <div class="card-comment${comment.isHidden ? ' is-hidden' : ''}">
                ${hiddenTag}
                <div class="card-comment-header">
                    <span class="card-comment-author">${this.escapeHtml(comment.authorName)}</span>
                    <span class="card-comment-time">${this.escapeHtml(timeText)}</span>
                </div>
                <div class="card-comment-text">${this.escapeHtml(comment.text)}</div>
                ${actions.length ? `<div class="card-comment-actions-row">${actions.join('')}</div>` : ''}
            </div>
        `;
    }

    async handleCardLike() {
        const profile = this.state.cardProfile;
        const t = this.getTranslation().social_card;
        if (!profile?.uid || !profile?.collectionId) return;
        if (!this.currentUser?.emailVerified) {
            this.showToast(t.like_need_verify, 'error');
            return;
        }
        const likeBtn = document.getElementById('btn-card-like');
        const likeCount = document.getElementById('card-like-count');
        likeBtn.disabled = true;
        try {
            const result = await toggleCardLike(profile.uid, profile.collectionId, this.currentUser);
            likeCount.textContent = String(result.count);
            likeBtn.setAttribute('aria-pressed', result.likedByMe ? 'true' : 'false');
        } catch (error) {
            this.showToast(t.like_need_verify, 'error');
        } finally {
            likeBtn.disabled = !this.currentUser?.emailVerified;
        }
    }

    async handleCardCommentSubmit() {
        if (this._commentPending) return;
        const profile = this.state.cardProfile;
        const t = this.getTranslation().social_card;
        if (!profile?.uid || !profile?.collectionId) return;
        if (!this.currentUser?.emailVerified) {
            this.showToast(t.comment_need_verify, 'error');
            return;
        }
        const input = document.getElementById('card-comment-input');
        const submitBtn = document.getElementById('btn-card-comment-submit');
        const text = input.value.trim();
        if (text.length < 2) {
            this.showToast(t.comment_too_short, 'error');
            return;
        }
        this._commentPending = true;
        submitBtn.disabled = true;
        try {
            await postCardComment(
                profile.uid,
                profile.collectionId,
                this.currentUser,
                text,
                this.auth.displayName(this.currentUser),
                this.currentUser.photoURL || ''
            );
            if (this.state.cardProfile !== profile) return;
            if (input.value.trim() === text) input.value = '';
            this.showToast(t.comment_posted, 'success');
            await this.renderCardSocial();
        } catch (error) {
            this.showToast(t.comment_failed, 'error');
        } finally {
            this._commentPending = false;
            submitBtn.disabled = !this.currentUser?.emailVerified;
        }
    }

    async handleCommentAction(action, commentId) {
        const t = this.getTranslation().social_card;
        if (action === 'report') {
            if (!confirm(t.comment_report_confirm)) return;
            try {
                await reportCardComment(commentId, this.currentUser);
                this.showToast(t.comment_reported, 'success');
                await this.renderCardSocial();
            } catch (error) {
                this.showToast(t.comment_failed, 'error');
            }
        } else if (action === 'delete') {
            if (!confirm(t.comment_delete_confirm)) return;
            try {
                await deleteCardComment(commentId);
                this.showToast(t.comment_deleted, 'success');
                await this.renderCardSocial();
            } catch (error) {
                this.showToast(t.comment_failed, 'error');
            }
        }
    }

    getProfile(note) {
        const entry = ALL_INGREDIENTS.find(x => x.name === note);
        return entry ? entry.profile : "其他";
    }

    async renderSocial() {
        const container = document.getElementById('match-list');
        const t = this.getTranslation().social;
        const lang = this.state.currentLang;
        const isEn = lang === 'en';
        container.innerHTML = `<div class="collection-empty">${isEn ? 'Loading public collections...' : '正在加载公开收藏夹...'}</div>`;

        try {
            const session = this.collectionSession;
            const publicUsers = await loadPublicUsers(this.currentUser);
            if (session !== this.collectionSession || lang !== this.state.currentLang) return;
            this.state.publicUsers = publicUsers;

            if (publicUsers.length === 0) {
                container.innerHTML = '';
                container.appendChild(this.buildEmptyState(t.no_public_users));
                return;
            }

            const myNotes = new Set();
            if (this.currentUser) {
                this.getAllOwnedPerfumes().forEach(p => {
                    allPerfumeNotes(p.notes).forEach(n => myNotes.add(n));
                });
            }
            const myNotesArray = Array.from(myNotes);
            const canScoreMatches = this.currentUser && myNotesArray.length > 0;

            if (!this.currentUser || myNotesArray.length === 0) {
                container.innerHTML = `<div class="social-hint">${this.escapeHtml(!this.currentUser ? t.guest_hint : t.no_perfume_tip)}</div>`;
            } else {
                container.innerHTML = '';
            }

            if (this.currentUser && this.collectionSession.status === 'ready' &&
                    (!this.communityVisible || !this.getOwnedCollections().some(item => item.shareScope !== 'private'))) {
                const status = document.createElement('div');
                status.className = 'social-hint';
                status.textContent = !this.communityVisible
                    ? (isEn ? 'Your community profile is hidden.' : '你的社区主页目前隐藏。')
                    : (isEn ? 'No collection is shared yet.' : '你还没有分享收藏夹。');
                container.appendChild(status);
            }

            const matches = publicUsers.map(user => {
                const otherNotes = Array.isArray(user.publicNoteSummary) ? user.publicNoteSummary : [];
                const otherSet = new Set(otherNotes);
                const intersection = myNotesArray.filter(x => otherSet.has(x));
                const union = new Set([...myNotesArray, ...otherNotes]);
                const score = canScoreMatches && union.size > 0 ? Math.round((intersection.length / union.size) * 100) : null;
                return { ...user, score, common: intersection, publicScentCount: otherNotes.length };
            }).sort((a, b) => {
                if (canScoreMatches && a.score !== b.score) return (b.score || 0) - (a.score || 0);
                return (b.publicPerfumeCount || 0) - (a.publicPerfumeCount || 0);
            });

            matches.forEach(m => {
                const el = document.createElement('div');
                el.className = 'match-card';
                const commonStr = m.common.map(note => localizeScentName(note, lang)).join(isEn ? ', ' : '、');
                const avatar = this.auth.renderAvatarMarkup(m.photoURL, m.ownerName || m.name, 'match-avatar-img', 'match-avatar');
                const badges = [
                    m.publicCollectionEnabled ? `<span class="social-badge">${this.escapeHtml(t.public_collection)}</span>` : '',
                    m.publicCardEnabled ? `<span class="social-badge">${this.escapeHtml(t.public_card)}</span>` : ''
                ].join('');
                const actions = [
                    m.publicCollectionEnabled ? `<button class="btn-outline social-action-btn" data-action="collection" data-user="${m.uid}">${this.escapeHtml(t.view_collection)}</button>` : '',
                    m.publicCardEnabled ? `<button class="btn-outline social-action-btn" data-action="card" data-user="${m.uid}">${this.escapeHtml(t.view_card)}</button>` : ''
                ].join('');

                el.innerHTML = `
                    ${avatar}
                    <div class="match-info">
                        <div class="social-badge-row">${badges}</div>
                        <h3 class="match-name">${this.escapeHtml(localizeCollectionName(m.collectionName, lang))}</h3>
                        <div class="social-owner-line">${this.escapeHtml(m.ownerName || m.name)}</div>
                        <div class="social-public-stats">${[
                            m.publicCollectionEnabled ? `${t.public_perfumes}: ${m.publicPerfumeCount}` : '',
                            `${t.public_scents}: ${m.publicScentCount}`
                        ].filter(Boolean).join(' · ')}</div>
                        ${canScoreMatches ? `<div class="social-common-line">${t.common_likes}: ${this.escapeHtml(commonStr || t.no_overlap)}</div>` : ''}
                    </div>
                    ${canScoreMatches ? `<div class="match-score"><span class="score-val">${m.score}%</span><span class="score-label">${t.match_score}</span></div>` : ''}
                    <div class="social-actions">${actions}</div>
                `;
                container.appendChild(el);
            });

            container.querySelectorAll('.social-action-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const user = matches.find(item => item.uid === btn.getAttribute('data-user'));
                    if (!user) return;
                    if (btn.getAttribute('data-action') === 'collection') this.openPublicCollection(user);
                    if (btn.getAttribute('data-action') === 'card') this.openSocialCard(user);
                });
            });
        } catch (error) {
            container.innerHTML = `<div class="collection-empty">${this.escapeHtml(this.getTranslation().toast.social_load_failed)}</div>`;
        }
    }

    buildEmptyState(message) {
        const wrapper = document.createElement('div');
        wrapper.className = 'empty-state';
        const orbs = document.createElement('div');
        orbs.className = 'empty-state-orbs';
        const palette = ['#f6c445', '#e87fa8', '#8d6e63', '#6aa84f', '#b7c2cc', '#d9b5b2'];
        const positions = [
            { x: 10, y: 30, size: 38 },
            { x: 38, y: 8, size: 30 },
            { x: 58, y: 42, size: 46 },
            { x: 82, y: 18, size: 28 },
            { x: 30, y: 58, size: 26 },
            { x: 72, y: 60, size: 34 }
        ];
        positions.forEach((p, i) => {
            const orb = document.createElement('div');
            orb.className = 'empty-state-orb';
            orb.style.width = `${p.size}px`;
            orb.style.height = `${p.size}px`;
            orb.style.left = `${p.x}%`;
            orb.style.top = `${p.y}%`;
            orb.style.background = palette[i % palette.length];
            orb.style.setProperty('--orb-delay', `${-i * 0.9}s`);
            orbs.appendChild(orb);
        });
        wrapper.appendChild(orbs);
        const msg = document.createElement('div');
        msg.className = 'empty-state-message';
        msg.textContent = message;
        wrapper.appendChild(msg);
        const quotes = this.getTranslation().empty_quotes || [];
        if (quotes.length) {
            const quote = document.createElement('div');
            quote.className = 'empty-state-quote';
            quote.textContent = `“${quotes[Math.floor(Math.random() * quotes.length)]}”`;
            wrapper.appendChild(quote);
        }
        return wrapper;
    }

    escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, (char) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[char]));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new ScentMateApp();
    window.app.init();
});
