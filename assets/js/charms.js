/**
 * ====================================
 * charms.js - 反混淆与注释版
 * ====================================
 * 功能: 护符升级模拟器
 */
$(document).ready(function() {

    // --- 1. 全局配置和常量 ---
    const CONFIG = {
        LS_OWNED_MATERIALS_KEY: 'ownedCharmMaterials', // 注意这里的键名与 gear 不同
        LS_USED_MATERIALS_KEY: 'usedCharmMaterials',   // 注意这里的键名与 gear 不同
        LS_CHARM_LEVELS_KEY: 'charmLevels',
        MAX_MATERIAL_AMOUNT: 9999999,
        MAX_CHARM_LEVEL: 16, // 护符的最高等级
        DEFAULT_LEVELS: { // 默认等级结构更复杂，按装备槽和路径划分
            '1': {'1': '0', '2': '0', '3': '0'},
            '2': {'1': '0', '2': '0', '3': '0'},
            '3': {'1': '0', '2': '0', '3': '0'},
            '4': {'1': '0', '2': '0', '3': '0'},
            '5': {'1': '0', '2': '0', '3': '0'},
            '6': {'1': '0', '2': '0', '3': '0'}
        },
        MATERIAL_ORDER: ['charmGuides', 'charmDesigns', 'charmSecrets'], // 护符材料的顺序
        MATERIAL_INFO: { // 材料的元数据，用于显示名称和图片
            'charmGuides': { name: 'Charm Guides', file: 'charm_guide.png' },
            'charmDesigns': { name: 'Charm Designs', file: 'charm_design.png' },
            'charmSecrets': { name: 'Charm Secrets', file: 'charm_secret.png' }
        }
    };

    // --- 2. 应用的动态状态 ---
    let state = {
        ownedMaterials: {},   // 拥有的护符材料
        usedMaterials: {},    // 已用的护符材料
        selectedLevels: {},   // 选中的护符等级 (按装备ID和路径ID)
        charmData: null,      // 从 charms.json 加载的护符数据
        selectedCharmId: null, // 当前选中的护符 (对应装备槽 1-6)
        selectedPathId: null,  // 当前选中的升级路径 (1-3)
        customDropdowns: {}   // 自定义下拉菜单实例
    };

    // --- 3. 数据持久化函数 ---
    // (与 gears.js 类似，但键名不同)
    function loadDataFromLocalStorage() {
        state.ownedMaterials = JSON.parse(localStorage.getItem(CONFIG.LS_OWNED_MATERIALS_KEY)) || {};
        state.usedMaterials = JSON.parse(localStorage.getItem(CONFIG.LS_USED_MATERIALS_KEY)) || {};
        state.selectedLevels = JSON.parse(localStorage.getItem(CONFIG.LS_CHARM_LEVELS_KEY)) || structuredClone(CONFIG.DEFAULT_LEVELS);
    }

    function saveDataToLocalStorage(keyToSave) {
        const storageMap = {
            'ownedMaterials': CONFIG.LS_OWNED_MATERIALS_KEY,
            'usedMaterials': CONFIG.LS_USED_MATERIALS_KEY,
            'selectedLevels': CONFIG.LS_CHARM_LEVELS_KEY
        };
        if (storageMap[keyToSave]) {
            localStorage.setItem(storageMap[keyToSave], JSON.stringify(state[keyToSave]));
        }
    }

    function clearDataFromLocalStorage(keyToClear) {
        const storageMap = {
            'ownedMaterials': CONFIG.LS_OWNED_MATERIALS_KEY,
            'usedMaterials': CONFIG.LS_USED_MATERIALS_KEY,
            'selectedLevels': CONFIG.LS_CHARM_LEVELS_KEY
        };
        if (storageMap[keyToClear]) {
            localStorage.removeItem(storageMap[keyToClear]);
            state[keyToClear] = (keyToClear === 'selectedLevels') ? structuredClone(CONFIG.DEFAULT_LEVELS) : {};
        }
    }

    // --- 4. 辅助与UI函数 ---
    // (与 gears.js 完全相同)
    function playSound(soundId) { /* ... */ }
    function showModal(modalSelector) { /* ... */ }
    function hideModal(modalSelector) { /* ... */ }
    function showCustomAlert(messageKey, fallbackMessage) { /* ... */ }
    
    // --- 5. 核心UI更新函数 ---

    /**
     * 获取材料的翻译名称
     */
    function getTranslatedMaterialName(materialKey) {
        const i18nKey = 'material_' + materialKey.toLowerCase();
        return window.translations?.[i18nKey] || CONFIG.MATERIAL_INFO[materialKey]?.name || materialKey;
    }

    /**
     * 更新顶部装备槽中嵌入的护符 perk 图标
     */
    function updateCharmPerkIconsInSlots() {
        if (!state.charmData) return;
        for (const charmId in state.selectedLevels) {
            for (const pathId in state.selectedLevels[charmId]) {
                const level = state.selectedLevels[charmId][pathId];
                const icon = state.charmData[charmId]?.paths[pathId]?.levels[level > 0 ? level : '0']?.icon || 'assets/images/charms/empty.png';
                $(`.charm-item-container[data-charm-id="${charmId}"] .charm-perk-icon[data-path-id="${pathId}"]`).attr('src', icon);
            }
        }
        updateSelectedCharmPerksDisplay();
    }
    
    /**
     * 更新中央区域显示的当前选中护符的3个 perk 图标
     */
    function updateSelectedCharmPerksDisplay() {
        if (!state.selectedCharmId) return;
        const perkIcons = $(`.charm-item-container[data-charm-id="${state.selectedCharmId}"]`).find('.charm-perk-icon');
        if (perkIcons.length === 3) {
            $('#upgrade-slot-top').html(perkIcons[0].outerHTML);
            $('#upgrade-slot-left').html(perkIcons[1].outerHTML);
            $('#upgrade-slot-right').html(perkIcons[2].outerHTML);
        }
    }

    /**
     * 更新已用护符材料的汇总
     */
    function updateUsedMaterialsSummary() {
        // ... (与 gears.js 类似，但处理的是护符材料)
    }

    /**
     * 渲染所有可选的护符材料 (用于添加材料时)
     */
    function renderAllPossibleMaterials() {
        const container = $('.materials');
        container.empty();
        const materialsHtml = CONFIG.MATERIAL_ORDER.map(key => {
            const info = CONFIG.MATERIAL_INFO[key];
            const name = getTranslatedMaterialName(key);
            return `
                <div class="material-box" data-mat-key="${key}">
                    <img src="assets/images/materials/${info.file}" alt="${name}" />
                    <div class="material-amount">0/0</div>
                </div>`;
        }).join('');
        container.html(materialsHtml);
    }
    
    /**
     * 显示升级所需材料
     */
    function displayRequiredMaterials(required) {
        // ... (与 gears.js 类似，但逻辑更简单，且有MAX状态)
    }
    
    /**
     * 更新当前选中护符和路径的等级显示
     */
    function updateSlotLevelText() {
        if (!state.selectedCharmId) {
            $('.slot-level-text').addClass('hidden');
            return;
        }
        $('.slot-level-text').removeClass('hidden');
        for (let i = 1; i <= 3; i++) {
            const level = state.selectedLevels[state.selectedCharmId]?.[i] || '0';
            $('#slot-level-' + i).text('Lv. ' + level);
        }
    }
    
    /**
     * 计算并更新升级所需材料
     */
    function updateRequiredMaterialsForSelectedPath() {
        if (!state.selectedPathId || !state.selectedCharmId || !state.charmData) {
            displayRequiredMaterials(null);
            return;
        }
        const currentLevel = parseInt(state.selectedLevels[state.selectedCharmId][state.selectedPathId], 10);
        if (currentLevel >= CONFIG.MAX_CHARM_LEVEL) {
            displayRequiredMaterials('MAX');
            return;
        }
        const nextLevelStr = (currentLevel + 1).toString();
        const nextLevelData = state.charmData[state.selectedCharmId]?.paths[state.selectedPathId]?.levels[nextLevelStr];
        displayRequiredMaterials(nextLevelData ? nextLevelData.materials : null);
    }

    /**
     * 创建用于设置初始等级的表单
     */
    function createLevelSetupForm() {
        // ... (动态创建表单和自定义下拉菜单)
    }

    // --- 6. 核心逻辑与事件绑定 ---

    window.onLanguageChange = function() {
        if (!window.translations) return;
        document.title = window.translations['charm_simulator_title'] || 'Charm Simulator';
        // ... 更新其他UI文本
        updateCharmPerkIconsInSlots();
        updateUsedMaterialsSummary();
        updateRequiredMaterialsForSelectedPath();
        if (!$('#levelModal').hasClass('hidden')) {
            createLevelSetupForm(); // 如果弹窗开着，重建表单以更新语言
        }
    };

    // 点击护符容器 (选择护符)
    $('.charm-item-container').on('click', function() {
        // ... (处理护符的选择和取消选择)
    });
    
    // 点击中央的 perk 槽 (选择升级路径)
    $('.card.card-wide').on('click', '.charm-slot', function(e) {
        // ... (处理路径的选择)
    });

    // 点击“升级”按钮
    $('#upgrade').on('click', function() {
        // ... (处理升级逻辑，检查材料，更新状态，保存数据，刷新UI)
    });
    
    // ... 其他事件绑定 (添加材料, 重置, 设置等级等)

    // --- 7. 应用初始化 ---
    function initializeApp() {
        loadDataFromLocalStorage();
        $.getJSON('assets/data/charms.json')
            .done(function(data) {
                state.charmData = data;
                if (window.onLanguageChange) {
                    window.onLanguageChange();
                }
            })
            .fail(function() {
                console.error('Failed to load charms.json');
            });
        renderAllPossibleMaterials();
        displayRequiredMaterials(null);
    }

    initializeApp();
});