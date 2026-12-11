export const DB = {
    scentProfiles: {
        "柑橘": ["香柠檬", "柠檬", "苦橙", "葡萄柚", "橘子", "青柠", "橙花油", "柚子", "苦橙叶", "佛手柑", "马鞭草", "醛", "克莱门丁橘", "小青柑", "金橘", "柑橘", "香橙", "蜜橘", "绿柑橘", "橙皮"],
        "花香": ["茉莉", "玫瑰", "依兰", "铃兰", "晚香玉", "鸢尾", "天竺葵", "薰衣草", "橙花", "紫罗兰", "牡丹", "木兰", "康乃馨", "黄葵", "菩提花", "椴树花", "洋槐", "老鹳草", "兰花", "天芥菜", "鸢尾草", "白花", "仙客来", "水仙", "小花茉莉", "五月玫瑰", "桂花", "白茉莉", "鸢尾根", "墨红玫瑰", "莲花", "百合", "奈若利橙花", "黄玉兰", "佛罗伦萨鸢尾", "雪绒花", "Hedione", "栀子花", "马黛花"],
        "木质": ["檀香木", "雪松", "香根草", "广藿香", "沉香(乌木)", "柏树", "愈创木", "松树", "橡木", "杜松", "苔藓", "冷杉香脂", "冷杉", "桃花心木", "梧桐", "莎草", "胡萝卜籽", "不凋花", "喀什米尔木", "榛木", "沉香", "奇楠", "巴拉圭愈创木", "檀香", "白檀", "木质香", "柚木", "香脂冷杉"],
        "辛辣": ["粉红胡椒", "黑胡椒", "小豆蔻", "肉桂", "丁香", "生姜", "肉豆蔻", "藏红花", "芫荽", "胡椒", "辛香料", "姜", "月桂叶", "新鲜茴香", "茴香", "葛缕子", "莳萝籽", "八角茴香", "四川花椒", "豆蔻"],
        "美食": ["香草", "零陵香豆", "焦糖", "巧克力", "蜂蜜", "咖啡", "杏仁", "椰子", "朗姆酒", "威士忌", "麦芽", "干邑白兰地", "大米", "豆乳", "米香", "芋头", "抹茶", "黑巧克力", "可可", "阿玛雷托"],
        "草本": ["薄荷", "罗勒", "迷迭香", "鼠尾草", "百里香", "茶叶", "烟草", "烟叶", "尤加利", "常春藤", "橡木苔", "蓝色洋甘菊", "绿薄荷", "龙蒿", "干草", "青草", "乌龙茶", "马黛茶", "摩洛哥艾蒿", "甜罗勒", "胡椒薄荷", "中式珠茶", "普洱茶", "茶香", "绿茶", "阿萨姆红茶", "茶", "白茶", "艾草", "留兰香", "布枯叶", "草本", "东方美人茶"],
        "果香": ["苹果", "桃子", "梨", "黑加仑", "无花果", "树莓", "菠萝", "西瓜", "橙子", "黑醋栗", "蜜瓜", "草莓", "青梨", "青苹果", "杏桃", "甜瓜", "樱桃", "清新香槟果香"],
        "树脂": ["琥珀", "乳香", "焚香", "没药", "安息香", "劳丹脂", "白松香", "灰琥珀", "岩玫瑰树脂"],
        "动物": ["麝香", "龙涎香", "海狸香", "皮革", "海藻", "黑麝香", "花香麝香", "白麝香", "丝绒麝香"],
        "绿叶": ["紫罗兰叶", "青绿", "苦瓜", "黄瓜", "松叶", "蕨类植物", "大黄", "绿叶", "海盐", "醋栗叶"]
    },
    descriptions: {
        "香柠檬": "清新、爽口的柑橘香，带有复杂的花香边缘。",
        "茉莉": "浓郁、华丽且甜美的花香。",
        "檀香木": "奶油般顺滑、奶香和柔软的木质香气。",
        "玫瑰": "经典、浪漫且清新的花香调。",
        "香根草": "来自根部的泥土、木质和烟熏气息。",
        "香草": "甜美、美食调和令人舒适的香气。",
        "麝香": "柔软、粉感和类似肌肤的动物气息。",
        "雪松": "干燥、木质，类似铅笔屑的香气。",
        "广藿香": "泥土、木质，略带甜味或薄荷味。",
        "粉红胡椒": "清新、辛辣，略带花香/玫瑰香。",
        "小豆蔻": "辛辣、芳香且略带树脂味的香调。",
        "琥珀": "温暖、甜美和树脂的调协。",
        "皮革": "烟熏、焦油和皮肤的气息。",
        "鸢尾": "粉感、花香和木质感。",
        "橙花": "清新、花香和柑橘味的花朵。",
        "薰衣草": "花香、草本和干净的芳香。",
        "沉香(乌木)": "浓郁、霉味、木质和坚果味。",
        "零陵香豆": "甜美、辛辣，带有杏仁和烟草的细微差别。",
        "乳香": "树脂、香脂和略带辛辣的焚香调。"
    }
};

export const ALL_INGREDIENTS = [];
Object.entries(DB.scentProfiles).forEach(([profile, list]) => {
    list.forEach(item => ALL_INGREDIENTS.push({ name: item, profile }));
});

export const PROFILE_COLORS = {
    "柑橘": "#f6c445",
    "花香": "#e87fa8",
    "木质": "#8d6e63",
    "辛辣": "#d9534f",
    "美食": "#c98a4b",
    "草本": "#6aa84f",
    "果香": "#e76f9e",
    "树脂": "#d4af37",
    "动物": "#7a6a5d",
    "绿叶": "#43a047",
    "其他": "#bdbdbd"
};

export const SCENT_TRANSLATIONS = {
    "柑橘": "Citrus", "香柠檬": "Bergamot", "柠檬": "Lemon", "苦橙": "Bitter Orange", "葡萄柚": "Grapefruit",
    "橘子": "Mandarin Orange", "青柠": "Lime", "橙花油": "Neroli Oil", "柚子": "Pomelo",
    "苦橙叶": "Petitgrain", "马鞭草": "Verbena", "醛": "Aldehydes",
    "克莱门丁橘": "Clementine", "小青柑": "Green Mandarin", "金橘": "Kumquat", "佛手柑": "Bergamot",
    "香橙": "Orange", "蜜橘": "Tangerine", "绿柑橘": "Green Mandarin", "橙皮": "Orange Peel", "橙子": "Orange",
    "花香": "Floral", "茉莉": "Jasmine", "玫瑰": "Rose", "依兰": "Ylang-Ylang", "铃兰": "Lily of the Valley",
    "晚香玉": "Tuberose", "鸢尾": "Iris", "橙花": "Orange Blossom", "牡丹": "Peony",
    "康乃馨": "Carnation", "黄葵": "Ambrette", "菩提花": "Linden Blossom", "椴树花": "Linden Flower",
    "洋槐": "Black Locust Blossom", "老鹳草": "Cranesbill", "天芥菜": "Heliotrope", "鸢尾草": "Iris Herb",
    "白花": "White Flowers", "仙客来": "Cyclamen", "水仙": "Narcissus", "小花茉莉": "Jasmine Sambac",
    "五月玫瑰": "May Rose", "桂花": "Osmanthus", "白茉莉": "White Jasmine", "鸢尾根": "Orris Root",
    "墨红玫瑰": "Dark Red Rose", "莲花": "Lotus", "百合": "Lily",
    "托斯卡纳烟叶": "Tuscan Tobacco Leaves", "桦木": "Birchwood",
    "雪松木": "Cedarwood", "愈创木香": "Guaiacum", "梨梗": "Pear Stem", "椰奶": "Coconut Milk",
    "浅色木材": "Blond Woods", "意大利柑橘": "Italian Citrus Fruits",
    "格蓬香脂": "Galbanum", "蒂穆尔花椒": "Timur Pepper", "降龙涎香醚": "Ambroxyde",
    "潘帕斯草": "Pampas Grass", "黑角豆木": "Algarrobo Negro", "柏木": "Cypress",
    "奈若利橙花": "Neroli", "黄玉兰": "Magnolia Champaca", "佛罗伦萨鸢尾": "Florentine Iris", "雪绒花": "Edelweiss",
    "Hedione": "Hedione", "栀子花": "Gardenia", "马黛花": "Mate Blossom", "天竺葵": "Geranium", "木兰": "Magnolia", "兰花": "Orchid", "紫罗兰": "Violet",
    "木质": "Woody", "檀香木": "Sandalwood", "雪松": "Cedar", "香根草": "Vetiver", "广藿香": "Patchouli",
    "沉香(乌木)": "Oud", "柏树": "Cypress", "愈创木": "Guaiac Wood", "松树": "Pine",
    "橡木": "Oak", "杜松": "Juniper", "苔藓": "Moss", "冷杉香脂": "Fir Balsam",
    "冷杉": "Fir", "桃花心木": "Mahogany", "梧桐": "Chinese Parasol Tree", "莎草": "Sedge",
    "胡萝卜籽": "Carrot Seed", "不凋花": "Immortelle", "喀什米尔木": "Cashmere Wood", "榛木": "Hazel Wood",
    "沉香": "Agarwood", "奇楠": "Kinam", "巴拉圭愈创木": "Paraguayan Guaiac Wood", "檀香": "Sandalwood", "白檀": "White Sandalwood",
    "木质香": "Woody Notes", "柚木": "Teakwood", "香脂冷杉": "Balsam Fir",
    "辛辣": "Spicy", "粉红胡椒": "Pink Pepper", "黑胡椒": "Black Pepper", "小豆蔻": "Cardamom", "肉桂": "Cinnamon",
    "生姜": "Fresh Ginger", "藏红花": "Saffron", "胡椒": "Pepper", "辛香料": "Spices", "姜": "Ginger",
    "肉豆蔻": "Nutmeg", "芫荽": "Coriander",
    "新鲜茴香": "Fresh Fennel", "茴香": "Fennel", "葛缕子": "Caraway", "莳萝籽": "Dill Seed", "八角茴香": "Star Anise",
    "四川花椒": "Sichuan Pepper", "豆蔻": "Cardamom", "丁香": "Clove", "月桂叶": "Bay Leaf",
    "美食": "Gourmand", "香草": "Vanilla", "零陵香豆": "Tonka Bean", "焦糖": "Caramel", "巧克力": "Chocolate",
    "蜂蜜": "Honey", "咖啡": "Coffee", "杏仁": "Almond", "椰子": "Coconut", "朗姆酒": "Rum",
    "威士忌": "Whisky", "麦芽": "Malt", "干邑白兰地": "Cognac", "大米": "Rice",
    "豆乳": "Soy Milk", "米香": "Rice Accord", "芋头": "Taro",
    "抹茶": "Matcha", "黑巧克力": "Dark Chocolate", "可可": "Cocoa", "阿玛雷托": "Amaretto",
    "薄荷": "Mint", "罗勒": "Basil", "迷迭香": "Rosemary", "鼠尾草": "Sage",
    "茶叶": "Tea Leaves", "烟草": "Tobacco", "烟叶": "Tobacco Leaf", "焚香": "Incense", "常春藤": "Ivy", "蓝色洋甘菊": "Blue Chamomile",
    "绿薄荷": "Green Mint", "龙蒿": "Tarragon", "干草": "Hay", "青草": "Fresh Grass", "乌龙茶": "Oolong Tea",
    "摩洛哥艾蒿": "Moroccan Mugwort", "甜罗勒": "Sweet Basil", "胡椒薄荷": "Peppermint", "中式珠茶": "Chinese Gunpowder Tea",
    "普洱茶": "Pu-erh Tea", "茶香": "Tea Accord", "绿茶": "Green Tea", "阿萨姆红茶": "Assam Black Tea", "茶": "Tea",
    "东方美人茶": "Oriental Beauty Tea",
    "白茶": "White Tea", "艾草": "Wormwood", "留兰香": "Spearmint", "布枯叶": "Buchu Leaf", "草本": "Herbal Notes",
    "薰衣草花": "Lavender Blossom",
    "马黛茶": "Mate", "橡木苔": "Oakmoss", "薰衣草": "Lavender", "尤加利": "Eucalyptus", "百里香": "Thyme",
    "果香": "Fruity", "苹果": "Apple", "桃子": "Peach", "梨": "Pear", "黑加仑": "Blackcurrant",
    "树莓": "Raspberry", "菠萝": "Pineapple", "西瓜": "Watermelon",
    "黑醋栗": "Blackcurrant", "蜜瓜": "Melon", "草莓": "Strawberry", "青梨": "Green Pear", "青苹果": "Green Apple",
    "清新香槟果香": "Fresh Sparkling Fruity Notes",
    "杏桃": "Apricot", "甜瓜": "Sweet Melon", "樱桃": "Cherry", "无花果": "Fig",
    "树脂": "Resinous", "琥珀": "Amber", "乳香": "Frankincense", "没药": "Myrrh", "安息香": "Benzoin",
    "灰琥珀": "Gray Amber", "岩玫瑰树脂": "Rock Rose Resin", "白松香": "White Rosin", "劳丹脂": "Labdanum",
    "动物": "Animalic", "麝香": "Musk", "龙涎香": "Ambergris", "海狸香": "Castoreum", "皮革": "Leather",
    "海藻": "Seaweed",
    "黑麝香": "Black Musk", "花香麝香": "Floral Musk", "白麝香": "White Musk", "丝绒麝香": "Velvet Musk",
    "绿叶": "Green", "紫罗兰叶": "Violet Leaf", "青绿": "Green Notes", "苦瓜": "Bitter Melon", "黄瓜": "Cucumber",
    "松叶": "Pine Needles", "蕨类植物": "Fern", "大黄": "Rhubarb", "海盐": "Sea Salt", "醋栗叶": "Cassis Leaf",
    "白玉兰": "White Magnolia", "芳香": "Aromatic Notes", "粉香": "Powdery Notes", "清香": "Fresh Notes", "其他": "Other"
};

const chineseScentNames = new Map();
for (const name of [...ALL_INGREDIENTS.map(ingredient => ingredient.name), ...Object.keys(SCENT_TRANSLATIONS)]) {
    const english = SCENT_TRANSLATIONS[name]?.toLowerCase();
    if (english && !chineseScentNames.has(english)) chineseScentNames.set(english, name);
}

export function localizeScentName(name, lang) {
    if (typeof name !== 'string') return name;
    if (lang === 'en') return Object.hasOwn(SCENT_TRANSLATIONS, name) ? SCENT_TRANSLATIONS[name] : name;
    return chineseScentNames.get(name.toLowerCase()) || name;
}

export function localizeCollectionName(name, lang) {
    const numbered = /^(?:收藏夹|Collection) ([1-9]\d*)$/.exec(name);
    if (numbered) return lang === 'en' ? `Collection ${numbered[1]}` : `收藏夹 ${numbered[1]}`;
    if (name === '默认收藏夹' || name === 'Default Collection') return lang === 'en' ? 'Default Collection' : '默认收藏夹';
    return name;
}

export const TRANSLATIONS = {
    zh: {
        page_title: "气味相投 - ScentMate",
        page_description: "ScentMate 是你的香水与香氛日记。收藏香水、香薰蜡烛和扩香，记录香调，生成专属气味名片和星云。",
        placeholders: { perfume_name: "例如：大地、栀子花扩香…", brand: "例如：Hermès…" },
        smart: { manual: '手动输入', manual_hint: '每种香气用空格分开，例如「佛手柑 柠檬」。香气名称内有空格时，请加双引号。', title: '智能录入（图片、文本）', image: '选择香调图片', image_hint: '选择包含清晰香调文字的图片。', text_label: '香调文字', placeholder: '输入香调，例如：葡萄柚、胡椒、天竺葵', parse: '解析香调', scanning: '正在读取图片文字…', review: '请核对识别出的文字，然后点击「解析香调」。', no_text: '没有识别到清晰的香调文字。请裁剪到香调区域、换一张原图，或直接输入。', failed: '图片文字识别失败，请重试或直接输入。', parsed: '已添加识别出的香调，请核对分组。' },
        nav: { home: "首页", collection: "气味收藏夹", card: "气味名片", social: "气味相投", login: "登录 / 注册" },
        home: { title: "你的香水与香氛日记", subtitle: "从香水到香薰蜡烛、扩香，收藏你喜欢的气味。<br>记录香调，生成专属气味名片和星云。", cta: "管理我的收藏", view_card: "查看我的星云" },
        collection: { title: "我的气味收藏", add: "+ 添加香水或香氛", record_new: "记录新香气", top: "前调", middle: "中调", base: "后调", delete_confirm: "确定删除这条香氛记录吗？", search: "搜索香水或香氛…", empty: "收藏夹还是空的。添加你喜欢的香水或香氛吧。", empty_search: "没有找到匹配的收藏记录。" },
        empty_quotes: ["气味先于记忆抵达。", "在等一缕风，把空白吹成形状。", "留白也是香气的一部分。", "一只空瓶，正在悄悄酝酿。", "气味未至，故事先在心里发芽。"],
        card: { overview: "气味概览", top_scents: "灵魂香调 (Top 3)", top_scents_hint: "气味名称由你在收藏夹中填写的成分决定。如果希望调整某个气味的出现频次，可以在收藏夹里编辑已记录的香调（例如把「墨红玫瑰」统一改为「玫瑰」），也可以保留原始名称——完全取决于你想呈现的方式。", top_pairs: "经典和弦", generated_by: "基于收藏中的香调生成", combo_label: "已选气味", combo_search: "搜索这组组合的香水", combo_clear: "清空", combo_hint: "在中心图上点选两个及以上气味或连线，可以让 AI 帮你找含有这组组合的香水。", combo_modal_title: "组合可能匹配的香水", combo_modal_subtitle: "包含 {0} 的香水：", combo_collection_matches: "收藏中匹配的香水", combo_ai_matches: "AI 推荐", combo_loading: "正在搜索 AI 推荐…", combo_no_more_matches: "AI 暂未找到更多匹配。", combo_note_count: "选择 2–{0} 种不同的香调可搜索 AI 推荐。", combo_timeout: "AI 搜索超时，请重试。", combo_retry: "重试", combo_empty_result: "暂时没找到明确含有这组组合的香水，可以尝试更换或减少几个气味再试。", combo_error: "AI 搜索失败，请稍后重试。", combo_disclaimer: "AI 推荐请以品牌发布的香调为准。", find_match: "寻找共鸣者", perfumes: "香水与香氛", scents: "独特气味", bottles: "款", types: "种", explorer: "气味探索者", default_quote: "在气味的迷宫中，你找到了属于自己的线索。", music_kicker: "古典音乐配对", music_link: "打开公开链接", music_change: "换一首", music_fallback_title: "暂未匹配到音乐", music_fallback_reason: "等这张气味名片更完整一点，再为它找一首真正贴合的古典作品。" },
        social: { title: "气味相投的伙伴", match_score: "共鸣度", common_likes: "共同喜好", no_overlap: "暂无显著重叠", no_perfume_tip: "你还没有收藏香氛，可以先看看大家的公开气味名片。", view_card: "查看气味名片", view_collection: "查看公开收藏", public_collection: "公开收藏夹", public_card: "公开气味名片", public_perfumes: "公开香水与香氛", public_scents: "公开气味", guest_hint: "未登录时可浏览所有公开资料，登录后还能按你的收藏计算共鸣度。", no_public_users: "还没有用户公开收藏夹或气味名片。" },
        profile: { title: "账户设置", subtitle: "设置你的昵称与头像，让你的气味名片更像你。", email_label: "登录邮箱", nickname_label: "昵称", nickname_placeholder: "输入你的昵称", preset_title: "默认昵称与头像", preset_hint: "点击一组预设即可同时应用头像和昵称，你也可以继续手动修改昵称。", random_btn: "换一组默认形象", upload_title: "自定义头像", upload_hint: "支持上传 JPG、PNG、WEBP，系统会自动裁成方形头像。", upload_btn: "上传头像", upload_replace_btn: "重新选择图片", custom_avatar_active: "当前使用自定义头像", save_btn: "保存账户设置", quick_stats: "我的收藏", perfume_count: "香水与香氛", scent_count: "独特气味", entry_title: "进入账户设置", need_nickname: "请输入昵称", save_error: "保存账户设置失败，请稍后重试", security_title: "账号安全", verify_status_label: "邮箱验证状态", verify_done: "已验证", verify_pending: "未验证", verify_hint: "未验证邮箱会影响后续找回密码和账号安全。", verify_send_btn: "发送验证邮件", verify_refresh_btn: "刷新验证状态", password_title: "修改密码", password_new_label: "新密码", password_confirm_label: "确认新密码", password_placeholder: "至少 6 位", password_save_btn: "更新密码", password_tip: "出于安全考虑，Firebase 可能要求你重新登录后再修改密码。", visibility_title: "新建收藏夹默认公开", visibility_hint: "这里设置的是新建收藏夹的默认公开状态；每个收藏夹仍可在收藏页单独修改。", visibility_status_title: "默认公开状态", visibility_private: "未公开", visibility_public: "已公开", public_collection_label: "默认公开收藏夹", public_collection_hint: "新建收藏夹时，默认允许别人查看公开收藏列表。", public_card_label: "默认公开气味名片", public_card_hint: "新建收藏夹时，默认允许别人查看根据该收藏夹生成的气味名片。" },
        modal: { add_perfume: "添加香水或香氛", edit_perfume: "编辑香氛记录", perfume_name: "香水或香氛名称", brand: "品牌", top_notes: "前调", middle_notes: "中调", base_notes: "后调", ai_lookup: "✨ AI 自动识别成分", ai_lookup_loading: "AI 识别中…", ai_lookup_hint: "填写名称、品牌和版本（如 EDP），搜索公开香调并查看来源。", ai_lookup_need_input: "请先填写名称，建议同时填写品牌。", ai_lookup_no_match: "未找到可核对的香调。可以补全品牌和浓度，换个写法再试，或手动输入。", ai_lookup_failed: "识别失败，请稍后重试。", ai_lookup_success: "已自动填入 {0} 个气味成分，可以继续手动调整。", clear_notes: "一键清空", notes_cleared: "已清空所有气味", ai_preview_title: "AI 识别结果", ai_preview_cancel: "取消", ai_preview_apply: "应用到表单", ai_preview_disclaimer: "香调来自公开产品资料，请核对名称和版本。", unlayered_notes: "未分层香调", ai_unlayered_filled: "已填入未分层香调，可以修改后保存。", ai_preview_citations: "香调来源", ai_community_label: "社区香调建议", ai_community_single_label: "低置信 · 单一来源", ai_community_single_summary: "版本 {0}。请核对下方资料库来源，再确认填入。", ai_community_summary: "核对版本 {0}。每项香调在至少两个资料库中列于同一层次，确认后可填入。", ai_community_apply: "确认并填入", ai_community_applied: "已把核对后的社区香调加入表单。", ai_community_sources: "社区来源", ai_community_sites: { "nosetime.com": "香水时代", "fragrantica.com": "Fragrantica", "parfumo.com": "Parfumo" }, ai_preview_references: "补充资料", ai_preview_references_only: "找到了相关页面，暂未核实这款产品的香调。", ai_reference_types: { retailer: "零售", directory: "香水资料库", editorial: "文章", discussion: "讨论" }, confidence_high: "高置信", confidence_medium: "中等置信", confidence_low: "低置信，仅供参考" },
        auth: { login_tab: "登录", register_tab: "注册", email: "电子邮箱", password: "密码", confirm_password: "确认密码", username: "用户名", login_btn: "登录", register_btn: "立即注册", logging_in: "登录中…", registering: "注册中…", logout_confirm: "确定要退出登录吗？", logout_btn: "退出登录", forgot: "忘记密码？", or: "或", google: "使用 Google 登录" },
        common: { cancel: "取消", save: "保存" },
        advisor: { open: "✨ 问 AI 顾问", title: "AI 香氛顾问", subtitle: "根据收藏里的香调和气味组合回答问题。", input_placeholder: "例如：根据这一收藏夹的口味，推荐几款 Le Labo", send: "发送", sending: "思考中…", thinking: "AI 顾问正在思考…", empty: "想问点什么？比如「根据这一收藏夹推荐三款 Diptyque 的香水」「这套调子最适合什么场合？」「夏天可以再加一瓶什么香水」", error: "回答生成失败，请稍后再试。", empty_collection: "这个收藏夹目前还是空的，AI 顾问会基于空收藏给出泛化建议。", disclaimer: "回答由 Spark-x2.6-4b 生成，仅供参考。", suggestions: ["根据这一收藏夹的口味推荐三款 Le Labo 的香水", "这套调子最适合什么场合？", "夏天可以再加一瓶什么香水？", "和这套灵魂香调相似但更温暖的香水有哪些？"] },
        social_card: { like_hint: "登录并验证邮箱后可点赞", like_need_verify: "请先验证邮箱再点赞", comments_title: "留言", comment_placeholder: "说点什么…", comment_hint: "登录并验证邮箱即可留言", comment_submit: "发送", comment_need_verify: "请先验证邮箱再留言", comment_too_short: "留言太短了，请再多写几个字。", comment_failed: "留言发送失败，请稍后重试。", comment_posted: "已发送", comment_report: "举报", comment_delete: "删除", comment_report_confirm: "确认举报这条留言？举报后将立即对其他用户隐藏。", comment_delete_confirm: "删除自己的留言？", comment_reported: "已举报，留言已隐藏", comment_deleted: "已删除", comment_hidden_tag: "已被举报隐藏", comments_empty: "还没有留言，来做第一个留言的人吧。" },
        feedback: { title: "意见反馈", intro: "告诉我们你想到的优化点、遇到的 bug 或界面建议，提交后会自动同步到 GitHub Issues。", category: "分类", cat_feature: "功能建议", cat_bug: "Bug 反馈", cat_ui: "界面 / 视觉", cat_other: "其他", field_title: "标题", field_desc: "详细描述", field_contact: "联系方式（可选）", submit: "提交反馈", submitting: "提交中…", disclaimer: "提交内容会作为公开 Issue 同步到 GitHub 仓库，请不要填写敏感信息。", success: "已提交，感谢反馈！", success_with_link: "已创建 Issue #{0}，感谢反馈！", error_too_short: "标题或描述太短，请再写详细一点。", error_failed: "提交失败，请稍后重试。", aria_open: "打开意见反馈" },
        toast: { saved: "已保存", updated: "已更新", deleted: "已删除", need_name: "请输入香水或香氛名称", need_notes: "请至少输入一种香气", parsed: "已解析出成分，默认添加到中调，请自行调整", not_found: "未识别出已知成分，请手动添加或检查拼写", profile_seeded: "已为你生成默认昵称与头像，可在账户设置中继续调整", profile_saved: "账户设置已保存", avatar_uploaded: "自定义头像已载入，记得保存", avatar_invalid: "请选择 JPG、PNG 或 WEBP 图片", verification_sent: "验证邮件已发送，请前往邮箱查收", verification_checked: "邮箱验证状态已刷新", password_mismatch: "两次输入的新密码不一致", password_updated: "密码已更新", password_need_input: "请填写新密码并确认", social_load_failed: "加载公开气味资料失败，请稍后重试", music_updated: "已更新古典音乐配对", music_need_perfumes: "先往收藏夹里添加香水或香氛，再更换音乐" }
    },
    en: {
        page_title: "ScentMate",
        page_description: "ScentMate is a journal for perfume and home fragrance. Record the notes of perfumes, scented candles, and diffusers, and turn your collection into a scent card and nebula.",
        placeholders: { perfume_name: "e.g. Terre d’Hermès or Gardenia Reed Diffuser…", brand: "e.g. Hermès…" },
        smart: { manual: 'Manual entry', manual_hint: 'Separate notes with spaces. Use double quotes for multi-word notes, e.g. Lemon "White Musk".', title: 'Smart entry (image, text)', image: 'Choose a note image', image_hint: 'Choose an image with a clear, written note list.', text_label: 'Note text', placeholder: 'Enter notes, e.g. Grapefruit, Pepper, Geranium', parse: 'Parse notes', scanning: 'Reading the image…', review: 'Review the extracted text, then select Parse notes.', no_text: 'No clear note text was found. Crop to the note list, try the original image, or type the notes.', failed: 'Could not read the image. Try again or enter the notes manually.', parsed: 'Notes added. Check the groupings before saving.' },
        nav: { home: "Home", collection: "Collection", card: "Scent Card", social: "ScentMate", login: "Login / Sign Up" },
        home: { title: "A Journal for Perfume & Home Fragrance", subtitle: "Collect the scents you love, from perfumes to scented candles and diffusers.<br>Record their notes and create your own scent card and nebula.", cta: "Manage Collection", view_card: "View My Nebula" },
        collection: { title: "My Fragrance Collection", add: "+ Add Fragrance", record_new: "Add New", top: "Top", middle: "Middle", base: "Base", delete_confirm: "Delete this fragrance entry?", search: "Search fragrances…", empty: "Your collection is empty. Add a perfume or home fragrance you love.", empty_search: "No matching fragrances found." },
        empty_quotes: ["Scent arrives before memory.", "Waiting for a breeze to shape the silence.", "Emptiness is also part of the perfume.", "An empty bottle, quietly brewing.", "Before the scent arrives, the story begins inside."],
        card: { overview: "Overview", top_scents: "Soul Notes", top_scents_hint: "Scent names come from what you typed in your collection. To shift how often a scent appears, edit the notes in your collection (e.g. unify variants under one common name), or keep them separate — it's entirely up to how you want this card to read.", top_pairs: "Signature Chords", generated_by: "Generated based on your collection", combo_label: "Selected", combo_search: "Find perfumes with this combo", combo_clear: "Clear", combo_hint: "Tap two or more notes — or a connection line — to let AI suggest perfumes that contain this combo.", combo_modal_title: "Possible matching perfumes", combo_modal_subtitle: "Perfumes containing {0}:", combo_collection_matches: "Matches in this collection", combo_ai_matches: "AI suggestions", combo_loading: "Searching for AI suggestions…", combo_no_more_matches: "AI found no additional matches.", combo_note_count: "Choose 2–{0} different notes for AI suggestions.", combo_timeout: "AI search timed out. Try again.", combo_retry: "Retry", combo_empty_result: "Couldn't find perfumes clearly matching this combo. Try a different or smaller set.", combo_error: "AI search failed, please try again.", combo_disclaimer: "Check AI suggestions against the brand’s published notes.", find_match: "Find Resonance", perfumes: "Fragrances", scents: "Unique Scents", bottles: "", types: "types", explorer: "Scent Explorer", default_quote: "In the labyrinth of scents, you found your thread.", music_kicker: "Classical Pairing", music_link: "Open Public Link", music_change: "Change Track", music_fallback_title: "No music pairing yet", music_fallback_reason: "Let this card settle a little more, then it will be easier to match it with the right classical work." },
        social: { title: "Scent Soulmates", match_score: "Resonance", common_likes: "Common Likes", no_overlap: "No significant overlap", no_perfume_tip: "Your collection is empty. Explore the public scent cards to get started.", view_card: "View Scent Card", view_collection: "View Public Collection", public_collection: "Public Collection", public_card: "Public Scent Card", public_perfumes: "Public Fragrances", public_scents: "Public Scents", guest_hint: "Guests can browse all public profiles. Sign in to calculate resonance from your own collection.", no_public_users: "No one has shared a public collection or scent card yet." },
        profile: { title: "Account Settings", subtitle: "Set your nickname and avatar so your scent card feels more like you.", email_label: "Email", nickname_label: "Nickname", nickname_placeholder: "Enter your nickname", preset_title: "Default Nickname & Avatar", preset_hint: "Tap a preset to apply both the avatar and nickname, then tweak the nickname if you want.", random_btn: "Shuffle Defaults", upload_title: "Custom Avatar", upload_hint: "Upload JPG, PNG, or WEBP. The app crops it into a square avatar automatically.", upload_btn: "Upload Avatar", upload_replace_btn: "Choose Another", custom_avatar_active: "Using a custom avatar now", save_btn: "Save Settings", quick_stats: "My Collection", perfume_count: "Fragrances", scent_count: "Unique Scents", entry_title: "Open Account Settings", need_nickname: "Please enter a nickname", save_error: "Failed to save account settings, please try again", security_title: "Account Security", verify_status_label: "Email Verification", verify_done: "Verified", verify_pending: "Not verified", verify_hint: "Unverified email may affect password recovery and account security.", verify_send_btn: "Send Verification Email", verify_refresh_btn: "Refresh Status", password_title: "Change Password", password_new_label: "New Password", password_confirm_label: "Confirm Password", password_placeholder: "At least 6 characters", password_save_btn: "Update Password", password_tip: "For security, Firebase may require you to sign in again before changing your password.", visibility_title: "Default visibility for new collections", visibility_hint: "These are the defaults for newly created collections. Each collection can still be changed individually on the collection page.", visibility_status_title: "Default Visibility", visibility_private: "Private", visibility_public: "Public", public_collection_label: "Default public collection", public_collection_hint: "New collections will share their fragrance list by default.", public_card_label: "Default public scent card", public_card_hint: "New collections will share their generated scent card by default." },
        modal: { add_perfume: "Add Fragrance", edit_perfume: "Edit Fragrance", perfume_name: "Fragrance Name", brand: "Brand", top_notes: "Top Notes", middle_notes: "Heart Notes", base_notes: "Base Notes", ai_lookup: "✨ Auto-detect notes with AI", ai_lookup_loading: "AI looking up…", ai_lookup_hint: "Enter the name, brand and edition (e.g. EDP) to look up published notes and their sources.", ai_lookup_need_input: "Enter a fragrance name and, if available, the brand.", ai_lookup_no_match: "No verifiable notes found. Try the full brand and concentration, a different spelling, or manual input.", ai_lookup_failed: "Lookup failed, please try again.", ai_lookup_success: "Auto-filled {0} notes — feel free to tweak.", clear_notes: "Clear all", notes_cleared: "All notes cleared", ai_preview_title: "AI Result", ai_preview_cancel: "Cancel", ai_preview_apply: "Apply to form", ai_preview_disclaimer: "Notes come from public product information. Check the name and edition before applying.", unlayered_notes: "Unlayered notes", ai_unlayered_filled: "Added unlayered notes. You can edit them before saving.", ai_preview_citations: "Note sources", ai_community_label: "Community note suggestions", ai_community_single_label: "Low confidence · Single source", ai_community_single_summary: "Edition: {0}. Review the directory source below before applying.", ai_community_summary: "Edition: {0}. At least two directories list each suggested note in the same layer. Review before applying.", ai_community_apply: "Confirm and apply", ai_community_applied: "Added the reviewed community notes to the form.", ai_community_sources: "Community sources", ai_community_sites: { "nosetime.com": "NoseTime", "fragrantica.com": "Fragrantica", "parfumo.com": "Parfumo" }, ai_preview_references: "Further reading", ai_preview_references_only: "Related pages are available. The notes for this fragrance still need verification.", ai_reference_types: { retailer: "Retailer", directory: "Fragrance directory", editorial: "Article", discussion: "Discussion" }, confidence_high: "High confidence", confidence_medium: "Medium confidence", confidence_low: "Low confidence — use with caution" },
        auth: { login_tab: "Login", register_tab: "Register", email: "Email", password: "Password", confirm_password: "Confirm Password", username: "Username", login_btn: "Login", register_btn: "Register Now", logging_in: "Signing in…", registering: "Signing up…", logout_confirm: "Are you sure you want to logout?", logout_btn: "Sign Out", forgot: "Forgot password?", or: "OR", google: "Sign in with Google" },
        common: { cancel: "Cancel", save: "Save" },
        advisor: { open: "✨ Ask the AI advisor", title: "AI Fragrance Advisor", subtitle: "Answers based on the notes and scent combinations in this collection.", input_placeholder: "e.g. Based on this collection, recommend a few Le Labo scents", send: "Send", sending: "Thinking…", thinking: "Advisor is thinking…", empty: "Ask anything — e.g. \"Based on this collection, recommend three Diptyque scents\", \"What summer perfume fits this profile?\", \"What occasion suits this taste?\"", error: "Failed to get a reply, please try again.", empty_collection: "This collection is empty — the advisor will give generic suggestions.", disclaimer: "Replies are generated by Spark-x2.6-4b, for reference only.", suggestions: ["Recommend three Le Labo perfumes for this collection's taste", "What summer perfume fits this profile?", "What occasion suits this taste?", "Perfumes similar to these soul notes but warmer?"] },
        social_card: { like_hint: "Sign in and verify your email to like", like_need_verify: "Verify your email first to like", comments_title: "Comments", comment_placeholder: "Say something…", comment_hint: "Sign in and verify your email to comment", comment_submit: "Send", comment_need_verify: "Verify your email first to comment", comment_too_short: "Comment too short, please add a few more words.", comment_failed: "Failed to send comment, please try again.", comment_posted: "Sent", comment_report: "Report", comment_delete: "Delete", comment_report_confirm: "Report this comment? It will be hidden from others immediately.", comment_delete_confirm: "Delete your comment?", comment_reported: "Reported and hidden", comment_deleted: "Deleted", comment_hidden_tag: "Hidden by report", comments_empty: "No comments yet. Be the first to chime in." },
        feedback: { title: "Feedback", intro: "Share product ideas, bug reports, or UI suggestions. Your message becomes a GitHub Issue we can track.", category: "Category", cat_feature: "Feature idea", cat_bug: "Bug report", cat_ui: "UI / Visual", cat_other: "Other", field_title: "Title", field_desc: "Details", field_contact: "Contact (optional)", submit: "Send feedback", submitting: "Sending…", disclaimer: "Your message is filed as a public GitHub Issue, please avoid sensitive info.", success: "Thanks! Your feedback was sent.", success_with_link: "Created issue #{0}, thanks!", error_too_short: "Title or description is too short, please add a bit more detail.", error_failed: "Submission failed, please try again.", aria_open: "Open feedback" },
        toast: { saved: "Saved", updated: "Updated", deleted: "Deleted", need_name: "Please enter a fragrance name", need_notes: "Please enter at least one note", parsed: "Notes parsed and added to Heart by default, please adjust", not_found: "No known notes recognized, please add manually or check spelling", profile_seeded: "A default nickname and avatar are ready for you in account settings", profile_saved: "Account settings saved", avatar_uploaded: "Custom avatar loaded, remember to save", avatar_invalid: "Please choose a JPG, PNG, or WEBP image", verification_sent: "Verification email sent. Please check your inbox", verification_checked: "Email verification status refreshed", password_mismatch: "The new passwords do not match", password_updated: "Password updated", password_need_input: "Please enter and confirm the new password", social_load_failed: "Failed to load public scent profiles, please try again later", music_updated: "Classical pairing updated", music_need_perfumes: "Add a fragrance before changing the music pairing" }
    }
};
