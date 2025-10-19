/**
 * ====================================
 * gears.js - 修复完整版
 * ====================================
 * 功能: 装备升级模拟器
 */

// 暴露state到全局用于调试和诊断
let state = {
    ownedMaterials: {},
    usedMaterials: {}, 
    selectedLevels: {},
    gearData: null,
    selectedGearId: null,
    customDropdowns: {}
};
window._gearState = state; // 用于调试

$(document).ready(function() {

    // --- 1. 全局配置和常量 ---
    const CONFIG = {
        LS_OWNED_MATERIALS_KEY: 'ownedMaterials',
        LS_USED_MATERIALS_KEY: 'usedMaterials',
        LS_GEAR_LEVELS_KEY: 'gearLevels',
        MAX_MATERIAL_AMOUNT: 9999999,
        MAX_GEAR_LEVEL: 42,
        DEFAULT_LEVELS: { '1': '0', '2': '0', '3': '0', '4': '0', '5': '0', '6': '0' },
        MATERIAL_ORDER: ['Hardened_Alloy', 'Polishing_Solution', 'Design_Plans', 'Lunar_Amber']
    };
    const TRANSLATION_KEYS = {
    gear_simulator_title: 'Gear Simulator',
    gears_total_used: 'Total Material Used',
    gears_add_material_button: 'Add',
    alert_no_gear_selected: 'No gear selected!',
    alert_max_level_reached: 'Max level reached!',
    alert_not_enough_materials: 'Not enough materials!',
    alert_material_limit_exceeded: 'Material amount cannot exceed the limit.',
    alert_start_levels_saved: 'Start levels saved!',
    alert_levels_reset: 'Start levels have been reset.',
    material_hardened_alloy: 'Hardened Alloy',
material_polishing_solution: 'Polishing Solution', 
    material_design_plans: 'Design Plans',
    material_lunar_amber: 'Lunar Amber'
};

    // --- 2. 数据持久化函数 ---

    /**
     * 从 localStorage 加载所有数据到 state 对象
     */
    function loadDataFromLocalStorage() {
        try {
            const owned = localStorage.getItem(CONFIG.LS_OWNED_MATERIALS_KEY);
            const used = localStorage.getItem(CONFIG.LS_USED_MATERIALS_KEY);
            const levels = localStorage.getItem(CONFIG.LS_GEAR_LEVELS_KEY);
            
            state.ownedMaterials = owned ? JSON.parse(owned) : {};
            state.usedMaterials = used ? JSON.parse(used) : {};
            state.selectedLevels = levels ? JSON.parse(levels) : structuredClone(CONFIG.DEFAULT_LEVELS);
            
            console.log('Loaded from localStorage:', {
                owned: Object.keys(state.ownedMaterials).length,
                used: Object.keys(state.usedMaterials).length, 
                levels: state.selectedLevels
            });
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            // 重置为默认值
            state.ownedMaterials = {};
            state.usedMaterials = {};
            state.selectedLevels = structuredClone(CONFIG.DEFAULT_LEVELS);
        }
    }

    /**
     * 将 state 中的指定数据保存到 localStorage
     */
    function saveDataToLocalStorage(keyToSave) {
        const storageMap = {
            'ownedMaterials': CONFIG.LS_OWNED_MATERIALS_KEY,
            'usedMaterials': CONFIG.LS_USED_MATERIALS_KEY,
            'selectedLevels': CONFIG.LS_GEAR_LEVELS_KEY
        };
        if (storageMap[keyToSave]) {
            try {
                localStorage.setItem(storageMap[keyToSave], JSON.stringify(state[keyToSave]));
                console.log('Saved to localStorage:', keyToSave, state[keyToSave]);
            } catch (error) {
                console.error('Error saving to localStorage:', error);
            }
        }
    }

    /**
     * 从 localStorage 和 state 中清除指定数据
     */
    function clearDataFromLocalStorage(keyToClear) {
        const storageMap = {
            'ownedMaterials': CONFIG.LS_OWNED_MATERIALS_KEY,
            'usedMaterials': CONFIG.LS_USED_MATERIALS_KEY,
            'selectedLevels': CONFIG.LS_GEAR_LEVELS_KEY
        };
        if (storageMap[keyToClear]) {
            localStorage.removeItem(storageMap[keyToClear]);
            state[keyToClear] = (keyToClear === 'selectedLevels') ? structuredClone(CONFIG.DEFAULT_LEVELS) : {};
            console.log('Cleared from localStorage:', keyToClear);
        }
    }

    // --- 3. 辅助与UI函数 ---

    /**
     * 播放音效
     */
    function playSound(soundId) {
        const audio = document.getElementById(soundId);
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(error => console.error(`Audio play failed for #${soundId}:`, error));
        }
    }

    /**
     * 显示模态框
     */
    function showModal(modalSelector) {
        $('body').addClass('modal-open');
        $(modalSelector).removeClass('hidden');
        console.log('Modal shown:', modalSelector);
    }

    /**
     * 隐藏模态框
     */
    function hideModal(modalSelector) {
        $('body').removeClass('modal-open');
        $(modalSelector).addClass('hidden');
    }
    
    /**
     * 显示自定义提示信息
     */
    function showCustomAlert(messageKey, fallbackMessage) {
        const message = window.translations?.[messageKey] || fallbackMessage;
        $('#custom-alert-message').text(message);
        showModal('#custom-alert');
    }

    /**
     * 安全的jQuery操作
     */
    function safeJQuery(selector, callback) {
        const $element = $(selector);
        if ($element.length) {
            callback($element);
            return true;
        } else {
            console.warn('Element not found:', selector);
            return false;
        }
    }

    // --- 4. 核心UI更新函数 ---

    /**
     * 更新所有装备格子的显示
     */
    function updateAllGearDisplay() {
    if (!state.gearData) {
        console.log('No gear data available for display');
        return;
    }

    const translations = window.translations || {};

    Object.keys(state.gearData).forEach(gearId => {
        const currentLevel = state.selectedLevels[gearId] || '0';
        const levelData = state.gearData[gearId].levels[currentLevel];

        safeJQuery('#gear-tier-' + gearId, ($el) => {
            $el.text(levelData?.gear_tier || '');
        });
        
        const gearNameKey = 'gear_name_' + (levelData?.gear_name?.toLowerCase().replace(/ /g, '_') || 'default');
        const translatedName = translations[gearNameKey] || levelData?.gear_name || 'Default Gear';
        
        safeJQuery('#icon-data-' + gearId, ($el) => {
            $el.html(levelData?.icon ? `<img src="${levelData.icon}" class="gear-img" alt="${translatedName}" />` : '');
        });
        
        safeJQuery('#gear-stars-' + gearId, ($el) => {
            const starsHtml = '<span class="star">⭐</span>'.repeat(levelData?.stars || 0);
            $el.html(starsHtml);
        });
    });
    
    console.log('Updated gear display for all slots');
}

    /**
     * 更新装备预览
     */
    function updateGearPreview() {
        if (!state.selectedGearId || !state.gearData) {
            $('#gear-preview').addClass('hidden');
            return;
        }

        const currentLevel = state.selectedLevels[state.selectedGearId] || '0';
        const levelData = state.gearData[state.selectedGearId]?.levels?.[currentLevel];

        if (currentLevel > 0 && levelData?.preview) {
            $('#gear-preview').find('img').attr('src', levelData.preview);
            $('#gear-preview').removeClass('hidden');
        } else {
            $('#gear-preview').addClass('hidden');
        }
    }
    
    /**
     * 更新已用材料汇总
     */
    /**
 * 更新已用材料汇总 - 适配新HTML结构
 */
function updateUsedMaterialsSummary() {
    const summaryContainer = $('#used-material-summary');
    const summaryTitle = $('#used-materials-title'); // 改为使用ID选择器
    
    const translations = window.translations || {};
    
    if (Object.keys(state.usedMaterials).length === 0 || Object.values(state.usedMaterials).every(v => v === 0)) {
        summaryContainer.empty().addClass('hidden');
        summaryTitle.addClass('hidden');
        return;
    }

    const materialsHtml = Object.entries(state.usedMaterials)
        .filter(([, amount]) => amount > 0)
        .map(([name, amount]) => {
            const nameKey = 'material_' + name.toLowerCase();
            const translatedName = translations[nameKey] || TRANSLATION_KEYS[nameKey] || name.replace(/_/g, ' ');
            return `<div class="material-row"><span class="material-name">${translatedName}</span><span class="material-total">${amount.toLocaleString()}</span></div>`;
        })
        .join('');

    const titleText = translations['gears_total_used'] || TRANSLATION_KEYS.gears_total_used;
    summaryTitle.text(titleText).removeClass('hidden');
    
    const summaryCard = `<div class="used-materials-summary-card"><div class="materials-list">${materialsHtml}</div></div>`;
    summaryContainer.html(summaryCard).removeClass('hidden');
}

    /**
     * 显示升级所需材料 - 修复版本
     */
/**
 * 显示升级所需材料 - 适配新HTML结构
 */
function displayRequiredMaterials(requiredMaterials) {
    const container = $('.materials'); // 改为选择 .materials 而不是 .card-materials
    const translations = window.translations || {};
    
    // 确保整个材料区域可见
    $('.card-materials').removeClass('hidden').show().css({
        'display': 'block',
        'opacity': '1',
        'visibility': 'visible'
    });
    
    if (!requiredMaterials || !Object.values(requiredMaterials).some(v => v > 0)) {
        container.html('<div class="max-materials"><span>MAX</span></div>');
        $('#upgrade').addClass('hidden');
        return;
    }

    // 确保升级按钮可见且样式正确
    $('#upgrade').removeClass('hidden').show().css({
        'display': 'block',
        'opacity': '1',
        'visibility': 'visible'
    });

    const materialsHtml = CONFIG.MATERIAL_ORDER.map(materialName => {
        const key = materialName.replace('.png', '');
        const nameKey = 'material_' + key.toLowerCase();
        const translatedName = translations[nameKey] || TRANSLATION_KEYS[nameKey] || key.replace(/_/g, ' ');

        return `
            <div class="material-box" data-mat-key="${key}">
                <img src="assets/images/materials/${materialName}.png" alt="${translatedName}" />
                <div class="material-amount">0/0</div>
            </div>`;
    }).join('');
    
    container.html(materialsHtml);

    // 确保材料盒子样式正确
    $('.material-box').each(function() {
        const materialKey = $(this).data('mat-key');
        const amountElement = $(this).find('.material-amount');
        const requiredAmount = requiredMaterials[materialKey] || 0;
        const ownedAmount = state.ownedMaterials[materialKey] || 0;

        amountElement.text(`${ownedAmount.toLocaleString()}/${requiredAmount.toLocaleString()}`);
        const color = requiredAmount === 0 ? 'gray' : (ownedAmount < requiredAmount ? '#F76262' : '#55E2B4');
        amountElement.css('color', color);
        
        // 确保材料盒子可见
        $(this).css({
            'display': 'flex',
            'opacity': '1',
            'visibility': 'visible'
        });
    });
}

    /**
     * 更新升级所需材料
     */
    function updateRequiredMaterialsForSelectedGear() {
        if (!state.selectedGearId || !state.gearData) {
            displayRequiredMaterials(null);
            return;
        }

        const currentLevel = parseInt(state.selectedLevels[state.selectedGearId], 10);
        const nextLevel = (currentLevel + 1).toString();
        const nextLevelData = state.gearData[state.selectedGearId]?.levels?.[nextLevel];

        displayRequiredMaterials(nextLevelData ? nextLevelData.materials : null);
    }

    /**
     * 创建自定义下拉菜单
     */
    function createCustomDropdown(gearId) {
        const container = document.getElementById('custom-select-' + gearId);
        if (!container) {
            console.error('Dropdown container not found: custom-select-' + gearId);
            return;
        }

        if (!state.gearData || !state.gearData[gearId]) {
            console.warn('No gear data for dropdown:', gearId);
            return;
        }

        container.innerHTML = `
            <div class="custom-select-trigger" tabindex="0">
                <div class="trigger-content">
                    <img src="assets/images/gears/default.png" alt="Level 0">
                    <span>Level 0</span>
                </div>
                <div class="arrow"></div>
            </div>
            <div class="custom-options"></div>
            <input type="hidden" name="${gearId}" class="level-input">
        `;

        const trigger = container.querySelector('.custom-select-trigger');
        const optionsContainer = container.querySelector('.custom-options');
        const hiddenInput = container.querySelector('.level-input');
        const triggerContent = trigger.querySelector('.trigger-content');
        
        const gearLevels = state.gearData[gearId].levels;
        const translations = window.translations || {};
        const fragment = document.createDocumentFragment();

        for (let i = 0; i <= CONFIG.MAX_GEAR_LEVEL; i++) {
            const levelStr = i.toString();
            const levelData = gearLevels[levelStr];
            if (!levelData && i > 0) continue;

            const option = document.createElement('div');
            option.classList.add('custom-option');
            option.dataset.value = levelStr;

            const levelNameKey = 'level_' + levelStr;
            const translatedLevelName = translations[levelNameKey] || 'Level ' + levelStr;
            const iconSrc = (i > 0 && levelData?.icon) ? levelData.icon : 'assets/images/gears/default.png';

            option.innerHTML = `<img src="${iconSrc}" alt="${translatedLevelName}"><span class="level-name">${translatedLevelName}</span>`;
            option.addEventListener('click', () => setSelected(option));
            fragment.appendChild(option);
        }
        optionsContainer.appendChild(fragment);

        function setSelected(optionElement, silent = false) {
            if (!optionElement) return;
            const value = optionElement.dataset.value;
            hiddenInput.value = value;
            triggerContent.innerHTML = optionElement.innerHTML;

            const currentSelected = optionsContainer.querySelector('.custom-option.selected');
            if (currentSelected) currentSelected.classList.remove('selected');
            optionElement.classList.add('selected');

            if (!silent) {
                trigger.classList.remove('open');
                optionsContainer.classList.remove('open');
            }
        }
        
        state.customDropdowns[gearId] = { setSelected };

        const initialLevel = state.selectedLevels[gearId] || '0';
        const initialOption = optionsContainer.querySelector(`.custom-option[data-value="${initialLevel}"]`);
        if (initialOption) {
            setSelected(initialOption, true);
        } else {
            console.warn('Initial option not found for level:', initialLevel);
        }

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            document.querySelectorAll('.custom-select-trigger.open').forEach(otherTrigger => {
                if (otherTrigger !== trigger) {
                    otherTrigger.classList.remove('open');
                    otherTrigger.nextElementSibling.classList.remove('open');
                }
            });

            const modalContent = trigger.closest('.modal-content');
            if (modalContent) {
                const triggerRect = trigger.getBoundingClientRect();
                const modalRect = modalContent.getBoundingClientRect();
                const spaceBelow = modalRect.bottom - triggerRect.bottom;
                const spaceAbove = triggerRect.top - modalRect.top;
                const requiredHeight = Math.min(optionsContainer.scrollHeight, 250);

                if (spaceBelow < requiredHeight && spaceAbove > spaceBelow) {
                    optionsContainer.classList.add('drop-up');
                } else {
                    optionsContainer.classList.remove('drop-up');
                }
            }

            trigger.classList.toggle('open');
            optionsContainer.classList.toggle('open');
        });
        
        console.log('Created dropdown for gear:', gearId);
    }

    /**
     * 初始化所有下拉菜单
     */
    function initializeAllDropdowns() {
        console.log('Initializing dropdowns...');
        for (let i = 1; i <= 6; i++) {
            createCustomDropdown(i.toString());
        }
        console.log('Dropdowns initialized');
    }
    
    // 点击页面其他地方时关闭所有下拉菜单
    document.addEventListener('click', (e) => {
        $('.custom-select-trigger.open').each(function() {
            if (!this.parentElement.contains(e.target)) {
                $(this).removeClass('open');
                $(this).siblings('.custom-options').removeClass('open');
            }
        });
    });

    // --- 5. 事件处理函数 ---

    /**
     * 处理装备格子点击
     */
    function handleGearBoxClick() {
        if (!state.gearData) {
            console.log('No gear data available');
            return;
        }
        
        playSound('click-sound');
        state.selectedGearId = $(this).attr('id');
        console.log('Selected gear:', state.selectedGearId);
        
        $('.gear-box').removeClass('glow-gold');
        $(this).addClass('glow-gold');
        
        updateGearPreview();
        updateRequiredMaterialsForSelectedGear();
    }

    /**
     * 处理升级按钮点击
     */
    function handleUpgradeClick() {
        if (!state.selectedGearId) {
            return showCustomAlert('alert_no_gear_selected', 'No gear selected!');
        }
        
        if (!state.gearData) {
            console.error('No gear data available for upgrade');
            return;
        }
        
        const currentLevel = parseInt(state.selectedLevels[state.selectedGearId], 10);
        if (currentLevel >= CONFIG.MAX_GEAR_LEVEL) {
            return showCustomAlert('alert_max_level_reached', 'Max level reached!');
        }

        const nextLevelStr = (currentLevel + 1).toString();
        const nextLevelData = state.gearData[state.selectedGearId]?.levels?.[nextLevelStr];
        if (!nextLevelData) {
            console.error('No next level data found:', nextLevelStr);
            return;
        }

        // 检查材料是否足够
        const requiredMaterials = nextLevelData.materials;
        for (const [material, requiredAmount] of Object.entries(requiredMaterials)) {
            if ((state.ownedMaterials[material] || 0) < requiredAmount) {
                return showCustomAlert('alert_not_enough_materials', 'Not enough materials to upgrade!');
            }
        }

        // 扣除材料
        for (const [material, consumedAmount] of Object.entries(requiredMaterials)) {
            state.ownedMaterials[material] -= consumedAmount;
            state.usedMaterials[material] = (state.usedMaterials[material] || 0) + consumedAmount;
        }

        // 提升等级
        state.selectedLevels[state.selectedGearId] = nextLevelStr;
        
        // 保存数据
        saveDataToLocalStorage('ownedMaterials');
        saveDataToLocalStorage('usedMaterials');
        saveDataToLocalStorage('selectedLevels');
        
        // 更新UI
        playSound('upgrade-sound');
        updateAllGearDisplay();
        updateUsedMaterialsSummary();
        updateGearPreview();
        updateRequiredMaterialsForSelectedGear();
        
        console.log('Upgraded gear', state.selectedGearId, 'to level', nextLevelStr);
    }

    /**
     * 处理材料添加
     */
    function handleMaterialAdd() {
        playSound('click-sound');
        const amountToAdd = parseInt($('#materialInput').val(), 10);
        const materialKey = $('#materialInput').data('mat-key');
        
        hideModal('#materialModal');
        if (!materialKey || isNaN(amountToAdd) || amountToAdd <= 0) return;

        const newTotal = (state.ownedMaterials[materialKey] || 0) + amountToAdd;
        if (newTotal > CONFIG.MAX_MATERIAL_AMOUNT) {
            return showCustomAlert('alert_material_limit_exceeded', 'Material amount cannot exceed the limit.');
        }

        state.ownedMaterials[materialKey] = newTotal;
        saveDataToLocalStorage('ownedMaterials');
        
        if (state.selectedGearId) {
            updateRequiredMaterialsForSelectedGear();
        }
        
        console.log('Added materials:', materialKey, amountToAdd);
    }

    // --- 6. 事件绑定 ---

    /**
     * 绑定所有事件监听器
     */
    function bindEventHandlers() {
        console.log('Binding event handlers...');
        
        // 装备选择
        $('.gear-box').off('click').on('click', handleGearBoxClick);
        
        // 升级按钮
        $('#upgrade').off('click').on('click', handleUpgradeClick);
        
        // 材料相关
        // 在 bindEventHandlers 函数中，修改材料点击事件
    
    // ... 其他事件绑定 ...
    
    // 材料相关 - 修改选择器
    $('.materials').off('click').on('click', '.material-box', function() {
        playSound('click-sound');
        const materialKey = $(this).data('mat-key');
        const materialName = $(this).find('img').attr('alt');
        const modalTitle = (window.translations?.['gears_add_material_button'] || 'Add') + ' ' + materialName;
        
        $('#modal-title').text(modalTitle);
        $('#materialInput').val('').data('mat-key', materialKey);
        showModal('#materialModal');
    });
   
        
        $('#confirmAdd').off('click').on('click', handleMaterialAdd);
        
        // 重置按钮
        $('#resetMaterialsBtn').off('click').on('click', function() {
            playSound('click-sound');
            clearDataFromLocalStorage('ownedMaterials');
            clearDataFromLocalStorage('usedMaterials');
            updateUsedMaterialsSummary();
            if (state.selectedGearId) {
                updateRequiredMaterialsForSelectedGear();
            }
        });
        
        // 等级设置
        $('#open-level-modal').off('click').on('click', () => {
            playSound('click-sound');
            for (const gearId in state.selectedLevels) {
                const level = state.selectedLevels[gearId];
                const dropdown = state.customDropdowns[gearId];
                if (dropdown) {
                    const optionToSelect = $(`#custom-select-${gearId} .custom-option[data-value="${level}"]`)[0];
                    if(optionToSelect) dropdown.setSelected(optionToSelect, true);
                }
            }
            showModal('#levelModal');
        });
        
        // 等级表单提交
        $('#levelForm').off('submit').on('submit', e => {
            e.preventDefault();
            playSound('click-sound');
            const formData = new FormData(e.target);
            for (const [gearId, level] of formData.entries()) {
                state.selectedLevels[gearId] = level.toString();
            }
            
            saveDataToLocalStorage('selectedLevels');
            hideModal('#levelModal');
            showCustomAlert('alert_start_levels_saved', 'Start levels saved!');
            
            updateAllGearDisplay();
            updateGearPreview();
            if (state.selectedGearId) {
                updateRequiredMaterialsForSelectedGear();
            }
        });
        
        // 重置等级
        $('#reset-levels').off('click').on('click', () => {
            playSound('click-sound');
            clearDataFromLocalStorage('selectedLevels');
            
            for (const gearId in state.customDropdowns) {
                const dropdown = state.customDropdowns[gearId];
                const optionToSelect = $(`#custom-select-${gearId} .custom-option[data-value="0"]`)[0];
                if (optionToSelect) dropdown.setSelected(optionToSelect, true);
            }
            
            $('#gear-preview').addClass('hidden');
            $('.materials').parent().addClass('hidden');
            updateAllGearDisplay();
            showCustomAlert('alert_levels_reset', 'Start levels have been reset.');
        });
        
        // 模态框关闭
        $('#alert-ok-btn, #cancelAdd, #cancelModal').off('click').on('click', function() {
            playSound('click-sound');
            hideModal($(this).closest('.modal-overlay'));
        });
        
        console.log('Event handlers bound');
    }

    // --- 7. 语言更改回调 ---
window.onLanguageChange = function() {
    console.log('Language changed, updating gear UI...');
    
    // 确保有翻译数据（使用fallback）
    const translations = window.translations || {};
    
    // 设置页面标题
    document.title = translations['gear_simulator_title'] || TRANSLATION_KEYS.gear_simulator_title;
    
    // 更新所有带 data-i18n-title 的元素
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.getAttribute('data-i18n-title');
        el.title = translations[key] || TRANSLATION_KEYS[key] || '';
    });

    // 更新UI组件
    if (state.gearData) {
        updateAllGearDisplay();
        updateUsedMaterialsSummary();
        updateRequiredMaterialsForSelectedGear();
    }
    
    console.log('Gear UI updated for new language');
};

    // --- 8. 数据辅助函数 ---

    /**
     * 创建fallback装备数据
     */
    function createFallbackGearData() {
        console.log('Creating fallback gear data');
        const fallbackData = {};
        for (let i = 1; i <= 6; i++) {
            fallbackData[i] = {
                levels: {
                    '0': {
                        gear_name: 'Default Gear',
                        icon: 'assets/images/gears/default.png',
                        gear_tier: '',
                        stars: 0
                    },
                    '1': {
                        gear_name: 'Level 1 Gear',
                        icon: 'assets/images/gears/default.png',
                        gear_tier: 'T1',
                        stars: 1,
                        materials: {
                            'Hardened_Alloy': 10,
                            'Polishing_Solution': 5
                        }
                    },
                    '2': {
                        gear_name: 'Level 2 Gear',
                        icon: 'assets/images/gears/default.png',
                        gear_tier: 'T1',
                        stars: 2,
                        materials: {
                            'Hardened_Alloy': 20,
                            'Polishing_Solution': 10,
                            'Design_Plans': 5
                        }
                    }
                }
            };
        }
        return fallbackData;
    }

    // --- 9. UI修复函数 ---

    /**
     * 修复UI元素显示问题
     */
    /**
 * 修复UI元素显示问题 - 适配新HTML结构
 */
function fixUIElements() {
    console.log('Fixing UI elements...');
    
    // 确保材料容器可见
    safeJQuery('.card-materials', ($el) => {
        $el.removeClass('hidden').show().css({
            'display': 'block',
            'opacity': '1',
            'visibility': 'visible'
        });
    });
    
    // 确保材料内容区域可见
    safeJQuery('.materials', ($el) => {
        $el.css({
            'display': 'flex',
            'opacity': '1',
            'visibility': 'visible'
        });
    });
    
    // 确保升级按钮可见（如果没有被逻辑隐藏）
    safeJQuery('#upgrade', ($el) => {
        if (!$el.hasClass('hidden')) {
            $el.show().css({
                'display': 'block',
                'opacity': '1',
                'visibility': 'visible'
            });
        }
    });
    
    console.log('UI elements fixed');
}

    // --- 10. 应用初始化 ---

    /**
     * 初始化应用
     */
    function initializeApp() {
        console.log('Starting gear simulator initialization...');
        
        // 加载数据
        loadDataFromLocalStorage();
        
        // 立即显示基础UI
        updateUsedMaterialsSummary();
        bindEventHandlers();
        
        // 加载装备数据
        $.getJSON('assets/data/gears.json')
            .done(function(data) {
                console.log('Gear data loaded successfully', data);
                state.gearData = data;
                
                // 确保有默认等级数据
                if (!state.selectedLevels || Object.keys(state.selectedLevels).length === 0) {
                    state.selectedLevels = structuredClone(CONFIG.DEFAULT_LEVELS);
                    saveDataToLocalStorage('selectedLevels');
                }
                
                // 初始化完整UI
                initializeAllDropdowns();
                updateAllGearDisplay();
                updateRequiredMaterialsForSelectedGear();
                
                // 修复UI显示问题
                setTimeout(() => {
                    fixUIElements();
                }, 100);
                
                // 触发语言更新
                if (typeof window.onLanguageChange === 'function') {
                    window.onLanguageChange();
                }
                
                console.log('Gear simulator fully initialized');
            })
            .fail(function(jqxhr, textStatus, error) {
                console.error('Failed to load gears.json:', textStatus, error);
                console.log('Using fallback data instead');
                
                // 使用fallback数据
                state.gearData = createFallbackGearData();
                initializeAllDropdowns();
                updateAllGearDisplay();
                
                // 修复UI显示问题
                setTimeout(() => {
                    fixUIElements();
                }, 100);
                
                if (typeof window.onLanguageChange === 'function') {
                    window.onLanguageChange();
                }
                
                console.log('Gear simulator initialized with fallback data');
            });
    }

    // --- 11. 调试工具 ---

    window.debugGears = {
        getState: () => state,
        reloadData: () => {
            $.getJSON('assets/data/gears.json')
                .done(data => {
                    state.gearData = data;
                    if (window.onLanguageChange) window.onLanguageChange();
                    console.log('Data reloaded', data);
                })
                .fail(() => {
                    console.log('Reload failed, using fallback');
                    state.gearData = createFallbackGearData();
                    if (window.onLanguageChange) window.onLanguageChange();
                });
        },
        resetAll: () => {
            localStorage.clear();
            state.ownedMaterials = {};
            state.usedMaterials = {};
            state.selectedLevels = structuredClone(CONFIG.DEFAULT_LEVELS);
            location.reload();
        },
        addMaterials: (material, amount) => {
            state.ownedMaterials[material] = (state.ownedMaterials[material] || 0) + amount;
            saveDataToLocalStorage('ownedMaterials');
            if (state.selectedGearId) updateRequiredMaterialsForSelectedGear();
            console.log('Added', amount, material);
        },
        fixUI: () => {
            fixUIElements();
            console.log('UI manually fixed');
        }
    };

    // --- 启动应用 ---
    initializeApp();
});