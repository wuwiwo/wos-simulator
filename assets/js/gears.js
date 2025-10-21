/**
 * ====================================
 * gears.js - 方案管理完整版（含复制导入）
 * ====================================
 * 功能: 装备升级模拟器 + 方案管理 + 快照功能 + 复制导入
 */

// 暴露state到全局用于调试和诊断
let state = {
    schemes: {
        scheme1: {
            name: "方案1",
            ownedMaterials: {},
            usedMaterials: {},
            selectedLevels: {},
            snapshot: null
        },
        scheme2: {
            name: "方案2",
            ownedMaterials: {},
            usedMaterials: {},
            selectedLevels: {},
            snapshot: null
        },
        scheme3: {
            name: "方案3",
            ownedMaterials: {},
            usedMaterials: {},
            selectedLevels: {},
            snapshot: null
        }
    },
    currentScheme: "scheme1",
    gearData: null,
    selectedGearId: null,
    customDropdowns: {},
    // 用于确认对话框的回调
    confirmCallback: null,
    // 用于复制导入的临时数据
    copyTarget: null,
    importData: null
};
window._gearState = state; // 用于调试

$(document).ready(function() {

    // --- 1. 全局配置和常量 ---
    const CONFIG = {
        LS_SCHEMES_KEY: 'gearSchemes',
        LS_CURRENT_SCHEME_KEY: 'currentGearScheme',
        MAX_MATERIAL_AMOUNT: 9999999,
        MAX_GEAR_LEVEL: 42,
        DEFAULT_LEVELS: {
            '1': '0',
            '2': '0',
            '3': '0',
            '4': '0',
            '5': '0',
            '6': '0'
        },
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
        material_lunar_amber: 'Lunar Amber',
        scheme_snapshot_indicator: '📸',
        scheme_save_snapshot: 'Save Snapshot',
        scheme_save_snapshot_title: 'Save current gear state to snapshot',
        scheme_load_snapshot: 'Load Snapshot',
        scheme_load_snapshot_title: 'Restore gear state from snapshot',
        scheme_rename: 'Rename',
        scheme_rename_title: 'Rename current scheme',
        scheme_guide: 'User Guide',
        scheme_snapshot_overwrite_confirm: 'This will overwrite the existing snapshot. Continue?',
        scheme_snapshot_load_confirm: 'This will overwrite all current progress. Restore snapshot?',
        scheme_snapshot_saved: 'Snapshot saved!',
        scheme_snapshot_loaded: 'Snapshot restored!',
        alert_invalid_amount: 'Please enter a valid amount!',
        scheme_copy: 'Copy Scheme',
        scheme_copy_title: 'Copy current scheme to another slot',
        scheme_import: 'Import Scheme',
        scheme_import_title: 'Import scheme from data',
        scheme_copy_description: 'Select target scheme to copy to:',
        scheme_import_description: 'Paste scheme data:',
        scheme_validate: 'Validate',
        scheme_copy_success: 'Scheme copied successfully!',
        scheme_import_success: 'Scheme imported successfully!',
        scheme_import_invalid: 'Invalid scheme data!',
        scheme_import_valid: 'Valid scheme data',
        scheme_current_scheme: '(Current)',
        scheme_will_overwrite: '(Will overwrite)',
        scheme_empty: '(Empty)'
    };

    // --- 2. 数据持久化函数 ---

    /**
     * 从 localStorage 加载所有数据到 state 对象
     */
    function loadDataFromLocalStorage() {
        try {
            const schemesData = localStorage.getItem(CONFIG.LS_SCHEMES_KEY);
            const currentScheme = localStorage.getItem(CONFIG.LS_CURRENT_SCHEME_KEY);

            if (schemesData) {
                const parsed = JSON.parse(schemesData);
                // 合并保存的数据，确保结构完整
                Object.keys(parsed).forEach(schemeId => {
                    if (state.schemes[schemeId]) {
                        state.schemes[schemeId] = {
                            ...state.schemes[schemeId],
                            ...parsed[schemeId]
                        };
                    }
                });
            }

            if (currentScheme && state.schemes[currentScheme]) {
                state.currentScheme = currentScheme;
            }

            console.log('Loaded from localStorage:', {
                currentScheme: state.currentScheme,
                schemes: Object.keys(state.schemes).length
            });
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            // 重置为默认值
            resetAllSchemes();
        }
    }

    /**
     * 保存所有方案数据到 localStorage
     */
    function saveAllDataToLocalStorage() {
        try {
            localStorage.setItem(CONFIG.LS_SCHEMES_KEY, JSON.stringify(state.schemes));
            localStorage.setItem(CONFIG.LS_CURRENT_SCHEME_KEY, state.currentScheme);
            console.log('Saved all data to localStorage');
        } catch (error) {
            console.error('Error saving to localStorage:', error);
        }
    }

    /**
     * 保存当前方案状态
     */
    function saveCurrentScheme() {
        const current = state.schemes[state.currentScheme];
        current.ownedMaterials = {
            ...state.ownedMaterials
        };
        current.usedMaterials = {
            ...state.usedMaterials
        };
        current.selectedLevels = {
            ...state.selectedLevels
        };
        saveAllDataToLocalStorage();
    }

    /**
     * 重置所有方案到默认状态
     */
    function resetAllSchemes() {
        state.schemes = {
            scheme1: {
                name: "方案1",
                ownedMaterials: {},
                usedMaterials: {},
                selectedLevels: structuredClone(CONFIG.DEFAULT_LEVELS),
                snapshot: null
            },
            scheme2: {
                name: "方案2",
                ownedMaterials: {},
                usedMaterials: {},
                selectedLevels: structuredClone(CONFIG.DEFAULT_LEVELS),
                snapshot: null
            },
            scheme3: {
                name: "方案3",
                ownedMaterials: {},
                usedMaterials: {},
                selectedLevels: structuredClone(CONFIG.DEFAULT_LEVELS),
                snapshot: null
            }
        };
        state.currentScheme = "scheme1";
        saveAllDataToLocalStorage();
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
     * 显示确认对话框
     */
    function showConfirmDialog(titleKey, messageKey, confirmCallback, cancelCallback) {
        const translations = window.translations || {};
        const title = translations[titleKey] || titleKey;
        const message = translations[messageKey] || messageKey;

        $('#confirm-title').text(title);
        $('#confirm-message').text(message);
        state.confirmCallback = confirmCallback;

        // 设置取消回调
        $('#confirm-cancel').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#confirmModal');
            if (cancelCallback) cancelCallback();
        });

        showModal('#confirmModal');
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
    function updateUsedMaterialsSummary() {
        const summaryContainer = $('#used-material-summary');
        const summaryTitle = $('#used-materials-title');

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
    function displayRequiredMaterials(requiredMaterials) {
        const container = $('.materials');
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

        state.customDropdowns[gearId] = {
            setSelected
        };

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

    // --- 5. 方案管理函数 ---

    /**
     * 切换到指定方案
     */
    function switchScheme(schemeId) {
        if (state.currentScheme === schemeId) return;

        console.log('Switching scheme from', state.currentScheme, 'to', schemeId);

        // 保存当前方案状态
        saveCurrentScheme();

        // 切换到新方案
        state.currentScheme = schemeId;
        const scheme = state.schemes[schemeId];

        // 更新状态
        state.ownedMaterials = {
            ...scheme.ownedMaterials
        };
        state.usedMaterials = {
            ...scheme.usedMaterials
        };
        state.selectedLevels = {
            ...scheme.selectedLevels
        };

        // 保存切换后的状态
        saveAllDataToLocalStorage();

        // 更新UI
        updateSchemeTabs();
        updateAllGearDisplay();
        updateUsedMaterialsSummary();
        updateRequiredMaterialsForSelectedGear();
        updateGearPreview();

        // 更新快照按钮状态
        updateSnapshotButtons();

        console.log('Switched to scheme:', schemeId);
    }

    /**
     * 更新方案选项卡UI
     */
    function updateSchemeTabs() {
        $('.scheme-tab').each(function() {
            const schemeId = $(this).data('scheme');
            const scheme = state.schemes[schemeId];
            const isActive = state.currentScheme === schemeId;
            const hasSnapshot = scheme.snapshot !== null;

            $(this).find('.scheme-name').text(scheme.name);
            $(this).toggleClass('active', isActive);
            $(this).toggleClass('has-snapshot', hasSnapshot);
        });
    }

    /**
     * 更新快照按钮状态
     */
    function updateSnapshotButtons() {
        const currentScheme = state.schemes[state.currentScheme];
        const hasSnapshot = currentScheme.snapshot !== null;

        $('#load-snapshot').prop('disabled', !hasSnapshot);

        // 更新按钮提示
        if (hasSnapshot) {
            const snapshotTime = new Date(currentScheme.snapshot.timestamp).toLocaleString();
            $('#load-snapshot').attr('title', `恢复快照 (保存于: ${snapshotTime})`);
        } else {
            $('#load-snapshot').removeAttr('title');
        }
    }

    /**
     * 保存快照
     */
    function saveSnapshot() {
        const currentScheme = state.schemes[state.currentScheme];
        const hasExistingSnapshot = currentScheme.snapshot !== null;

        if (hasExistingSnapshot) {
            showConfirmDialog(
                '确认操作',
                'scheme_snapshot_overwrite_confirm',
                () => {
                    performSaveSnapshot();
                }
            );
        } else {
            performSaveSnapshot();
        }
    }

    function performSaveSnapshot() {
        const snapshot = {
            name: `快照_${new Date().toLocaleString()}`,
            timestamp: Date.now(),
            data: {
                ownedMaterials: {
                    ...state.ownedMaterials
                },
                usedMaterials: {
                    ...state.usedMaterials
                },
                selectedLevels: {
                    ...state.selectedLevels
                },
                selectedGearId: state.selectedGearId
            }
        };

        state.schemes[state.currentScheme].snapshot = snapshot;
        saveAllDataToLocalStorage();
        updateSchemeTabs();
        updateSnapshotButtons();

        showCustomAlert('scheme_snapshot_saved', '快照已保存！');
        console.log('Snapshot saved for scheme:', state.currentScheme);
    }

    /**
     * 恢复快照
     */
    function loadSnapshot() {
        const currentScheme = state.schemes[state.currentScheme];
        if (!currentScheme.snapshot) return;

        showConfirmDialog(
            '确认操作',
            'scheme_snapshot_load_confirm',
            () => {
                performLoadSnapshot();
            }
        );
    }

    function performLoadSnapshot() {
        const snapshot = state.schemes[state.currentScheme].snapshot;
        const snapshotData = snapshot.data;

        state.ownedMaterials = {
            ...snapshotData.ownedMaterials
        };
        state.usedMaterials = {
            ...snapshotData.usedMaterials
        };
        state.selectedLevels = {
            ...snapshotData.selectedLevels
        };
        state.selectedGearId = snapshotData.selectedGearId;

        saveAllDataToLocalStorage();
        updateAllGearDisplay();
        updateUsedMaterialsSummary();
        updateRequiredMaterialsForSelectedGear();
        updateGearPreview();
        updateSnapshotButtons();

        showCustomAlert('scheme_snapshot_loaded', '快照已恢复！');
        console.log('Snapshot loaded for scheme:', state.currentScheme);
    }

    /**
     * 重命名当前方案
     */
    function renameScheme() {
        const currentScheme = state.schemes[state.currentScheme];
        $('#schemeNameInput').val(currentScheme.name);
        showModal('#renameModal');
    }

    /**
     * 复制当前方案到其他槽位
     */
    function copyScheme() {
        // 保存当前状态
        saveCurrentScheme();

        // 更新复制模态框
        updateCopyModal();
        showModal('#copyModal');
    }

    /**
     * 更新复制模态框
     */
    function updateCopyModal() {
        const translations = window.translations || {};

        $('.scheme-option').each(function() {
            const targetId = $(this).data('target');
            const targetScheme = state.schemes[targetId];
            const isCurrent = targetId === state.currentScheme;
            const hasData = Object.keys(targetScheme.ownedMaterials).length > 0 ||
                Object.keys(targetScheme.usedMaterials).length > 0 ||
                Object.values(targetScheme.selectedLevels).some(level => level !== '0');

            $(this).find('.scheme-name').text(targetScheme.name);

            let statusText = '';
            if (isCurrent) {
                statusText = translations['scheme_current_scheme'] || '(Current)';
                $(this).addClass('disabled').removeClass('selected');
            } else if (hasData) {
                statusText = translations['scheme_will_overwrite'] || '(Will overwrite)';
                $(this).removeClass('disabled');
            } else {
                statusText = translations['scheme_empty'] || '(Empty)';
                $(this).removeClass('disabled');
            }

            if (targetScheme.snapshot) {
                statusText += ' 📸';
            }

            $(this).find('.scheme-status').text(statusText);
            $(this).removeClass('selected');
        });

        state.copyTarget = null;
        $('#confirm-copy').prop('disabled', true);
    }

    /**
     * 执行方案复制
     */
    function performCopyScheme() {
        if (!state.copyTarget) return;

        const sourceScheme = state.schemes[state.currentScheme];
        const targetScheme = state.schemes[state.copyTarget];

        // 复制所有数据
        targetScheme.name = sourceScheme.name + ' (副本)';
        targetScheme.ownedMaterials = {
            ...sourceScheme.ownedMaterials
        };
        targetScheme.usedMaterials = {
            ...sourceScheme.usedMaterials
        };
        targetScheme.selectedLevels = {
            ...sourceScheme.selectedLevels
        };
        targetScheme.snapshot = sourceScheme.snapshot ? {
            ...sourceScheme.snapshot,
            name: sourceScheme.snapshot.name + ' (副本)'
        } : null;

        saveAllDataToLocalStorage();
        updateSchemeTabs();
        hideModal('#copyModal');

        showCustomAlert('scheme_copy_success', '方案复制成功！');
        console.log('Scheme copied from', state.currentScheme, 'to', state.copyTarget);
    }
    /**
     * 导出当前方案为JSON
     */
    function exportScheme() {
        const currentScheme = state.schemes[state.currentScheme];
        const exportData = {
            name: currentScheme.name,
            ownedMaterials: {
                ...currentScheme.ownedMaterials
            },
            usedMaterials: {
                ...currentScheme.usedMaterials
            },
            selectedLevels: {
                ...currentScheme.selectedLevels
            },
            snapshot: currentScheme.snapshot ? {
                ...currentScheme.snapshot
            } : null,
            exportTime: new Date().toLocaleString('zh-CN'),
            version: "2.0"
        };

        const jsonString = JSON.stringify(exportData, null, 2);
        $('#export-data').val(jsonString);
        showModal('#exportModal');
    }

    /**
     * 复制JSON到剪贴板
     */
    function copyJsonToClipboard() {
        const jsonText = $('#export-data').val();
        navigator.clipboard.writeText(jsonText).then(() => {
            // 显示复制成功反馈
            const originalText = $('#copy-json').text();
            $('#copy-json').text('已复制!');
            setTimeout(() => {
                $('#copy-json').text(originalText);
            }, 2000);
        }).catch(err => {
            console.error('复制失败:', err);
            showCustomAlert('复制失败，请手动复制文本');
        });
    }

    /**
     * 导入方案
     */
    function importScheme() {
        $('#import-data').val('');
        $('#import-preview-content').removeClass('valid invalid');
        $('#preview-name').text('-');
        $('#preview-materials').text('-');
        $('#preview-levels').text('-');
        $('#confirm-import').prop('disabled', true);
        state.importData = null;

        showModal('#importModal');
    }

    /**
     * 实时验证导入数据
     */
    function validateImportData() {
        const importText = $('#import-data').val().trim();
        const previewContent = $('#import-preview-content');

        if (!importText) {
            previewContent.removeClass('valid invalid');
            $('#preview-name').text('-');
            $('#preview-materials').text('-');
            $('#preview-levels').text('-');
            $('#confirm-import').prop('disabled', true);
            return;
        }

        try {
            const parsed = JSON.parse(importText);

            if (isValidSchemeData(parsed)) {
                state.importData = parsed;

                // 更新预览信息
                $('#preview-name').text(parsed.name);
                $('#preview-materials').text(Object.keys(parsed.ownedMaterials).length + ' 种材料');

                const totalLevel = Object.values(parsed.selectedLevels)
                    .reduce((sum, level) => sum + parseInt(level), 0);
                $('#preview-levels').text(`总等级: ${totalLevel}`);

                previewContent.removeClass('invalid').addClass('valid');
                $('#confirm-import').prop('disabled', false);
            } else {
                throw new Error('Invalid scheme structure');
            }
        } catch (error) {
            state.importData = null;
            $('#preview-name').text('无效数据');
            $('#preview-materials').text('-');
            $('#preview-levels').text('-');
            previewContent.removeClass('valid').addClass('invalid');
            $('#confirm-import').prop('disabled', true);
        }
    }

    /**
     * 执行方案导入
     */
    function performImportScheme() {
        if (!state.importData) return;

        const currentScheme = state.schemes[state.currentScheme];

        // 导入数据到当前方案
        currentScheme.name = state.importData.name;
        currentScheme.ownedMaterials = {
            ...state.importData.ownedMaterials
        };
        currentScheme.usedMaterials = {
            ...state.importData.usedMaterials
        };
        currentScheme.selectedLevels = {
            ...state.importData.selectedLevels
        };
        currentScheme.snapshot = state.importData.snapshot ? {
            ...state.importData.snapshot
        } : null;

        // 更新当前状态
        state.ownedMaterials = {
            ...currentScheme.ownedMaterials
        };
        state.usedMaterials = {
            ...currentScheme.usedMaterials
        };
        state.selectedLevels = {
            ...currentScheme.selectedLevels
        };

        saveAllDataToLocalStorage();
        updateSchemeTabs();
        updateSnapshotButtons();
        updateAllGearDisplay();
        updateUsedMaterialsSummary();
        updateRequiredMaterialsForSelectedGear();
        hideModal('#importModal');

        showCustomAlert('方案导入成功！');
        console.log('Scheme imported to', state.currentScheme);
    }

    /**
     * 验证方案数据结构
     */
    function isValidSchemeData(data) {
        const requiredFields = ['name', 'ownedMaterials', 'usedMaterials', 'selectedLevels'];
        const hasAllFields = requiredFields.every(field => field in data);

        return hasAllFields &&
            typeof data.name === 'string' &&
            typeof data.ownedMaterials === 'object' &&
            typeof data.usedMaterials === 'object' &&
            typeof data.selectedLevels === 'object';
    }

    // --- 6. 事件处理函数 ---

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
        saveCurrentScheme();

        // 更新UI
        playSound('upgrade-sound');
        updateAllGearDisplay();
        updateUsedMaterialsSummary();
        updateGearPreview();
        updateRequiredMaterialsForSelectedGear();

        console.log('Upgraded gear', state.selectedGearId, 'to level', nextLevelStr);
    }

    /**
     * 处理材料编辑
     */
    function handleMaterialEdit() {
        playSound('click-sound');
        const materialKey = $(this).data('mat-key');
        const currentAmount = state.ownedMaterials[materialKey] || 0;

        showMaterialEditModal(materialKey, currentAmount);
    }

    function showMaterialEditModal(materialKey, currentAmount) {
        const translations = window.translations || {};
        const nameKey = 'material_' + materialKey.toLowerCase();
        const materialName = translations[nameKey] || TRANSLATION_KEYS[nameKey] || materialKey.replace(/_/g, ' ');

        $('#modal-title').text(`编辑 ${materialName}`);
        $('#materialInput').val(currentAmount).data('mat-key', materialKey);
        $('#materialInput').attr('type', 'number');

        showModal('#materialModal');
    }

    function handleMaterialEditConfirm() {
        playSound('click-sound');
        const newAmount = parseInt($('#materialInput').val(), 10);
        const materialKey = $('#materialInput').data('mat-key');

        hideModal('#materialModal');

        if (!materialKey || isNaN(newAmount) || newAmount < 0) {
            showCustomAlert('alert_invalid_amount', '请输入有效的数量！');
            return;
        }

        if (newAmount > CONFIG.MAX_MATERIAL_AMOUNT) {
            showCustomAlert('alert_material_limit_exceeded', '材料数量不能超过限制。');
            return;
        }

        state.ownedMaterials[materialKey] = newAmount;
        saveCurrentScheme();

        if (state.selectedGearId) {
            updateRequiredMaterialsForSelectedGear();
        }

        console.log('材料数量已更新:', materialKey, newAmount);
    }

    // --- 7. 事件绑定 ---

    /**
     * 绑定所有事件监听器
     */
    function bindEventHandlers() {
        console.log('Binding event handlers...');

        // 装备选择
        $('.gear-box').off('click').on('click', handleGearBoxClick);

        // 升级按钮
        $('#upgrade').off('click').on('click', handleUpgradeClick);

        // 材料编辑（修改为编辑功能）
        $('.materials').off('click').on('click', '.material-box', handleMaterialEdit);

        // 材料编辑确认
        $('#confirmEdit').off('click').on('click', handleMaterialEditConfirm);
        $('#cancelEdit').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#materialModal');
        });

        // 方案选项卡点击
        $('.scheme-tab').off('click').on('click', function() {
            playSound('click-sound');
            const schemeId = $(this).data('scheme');
            switchScheme(schemeId);
        });

        // 快照功能
        $('#save-snapshot').off('click').on('click', function() {
            playSound('click-sound');
            saveSnapshot();
        });

        $('#load-snapshot').off('click').on('click', function() {
            playSound('click-sound');
            loadSnapshot();
        });

        // 复制方案
        $('#copy-scheme').off('click').on('click', function() {
            playSound('click-sound');
            copyScheme();
        });

        // 方案选择
        $('.scheme-option').off('click').on('click', function() {
            if ($(this).hasClass('disabled')) return;

            playSound('click-sound');
            $('.scheme-option').removeClass('selected');
            $(this).addClass('selected');

            state.copyTarget = $(this).data('target');
            $('#confirm-copy').prop('disabled', false);
        });

        $('#confirm-copy').off('click').on('click', function() {
            playSound('click-sound');
            performCopyScheme();
        });

        $('#cancel-copy').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#copyModal');
        });

        // 在 bindEventHandlers 函数中添加

        // 导出方案
        $('#export-scheme').off('click').on('click', function() {
            playSound('click-sound');
            exportScheme();
        });

        // 复制JSON
        $('#copy-json').off('click').on('click', function() {
            playSound('click-sound');
            copyJsonToClipboard();
        });

        // 关闭导出模态框
        $('#close-export').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#exportModal');
        });

        // 导入方案
        $('#import-scheme').off('click').on('click', function() {
            playSound('click-sound');
            importScheme();
        });

        // 实时验证导入数据
        $('#import-data').off('input').on('input', function() {
            validateImportData();
        });

        // 确认导入
        $('#confirm-import').off('click').on('click', function() {
            playSound('click-sound');
            performImportScheme();
        });

        // 取消导入
        $('#cancel-import').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#importModal');
        });

        $('#validate-import').off('click').on('click', function() {
            playSound('click-sound');
            validateImportData();
        });

        $('#confirm-import').off('click').on('click', function() {
            playSound('click-sound');
            performImportScheme();
        });

        $('#cancel-import').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#importModal');
        });

        // 方案重命名
        $('#rename-scheme').off('click').on('click', function() {
            playSound('click-sound');
            renameScheme();
        });

        $('#confirmRename').off('click').on('click', function() {
            playSound('click-sound');
            const newName = $('#schemeNameInput').val().trim();
            if (newName) {
                state.schemes[state.currentScheme].name = newName;
                saveAllDataToLocalStorage();
                updateSchemeTabs();
                hideModal('#renameModal');
            }
        });

        $('#cancelRename').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#renameModal');
        });

        // 操作指南
        $('#show-guide').off('click').on('click', function(e) {
            e.preventDefault();
            playSound('click-sound');
            showModal('#guideModal');
        });

        $('#close-guide').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#guideModal');
        });

        // 确认对话框
        $('#confirm-ok').off('click').on('click', function() {
            playSound('click-sound');
            hideModal('#confirmModal');
            if (state.confirmCallback) {
                state.confirmCallback();
                state.confirmCallback = null;
            }
        });

        // 重置按钮
        $('#resetMaterialsBtn').off('click').on('click', function() {
            playSound('click-sound');
            state.ownedMaterials = {};
            state.usedMaterials = {};
            saveCurrentScheme();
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
                    if (optionToSelect) dropdown.setSelected(optionToSelect, true);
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

            saveCurrentScheme();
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
            state.selectedLevels = structuredClone(CONFIG.DEFAULT_LEVELS);
            saveCurrentScheme();

            for (const gearId in state.customDropdowns) {
                const dropdown = state.customDropdowns[gearId];
                const optionToSelect = $(`#custom-select-${gearId} .custom-option[data-value="0"]`)[0];
                if (optionToSelect) dropdown.setSelected(optionToSelect, true);
            }

            $('#gear-preview').addClass('hidden');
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

    // --- 8. 语言更改回调 ---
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
            updateSchemeTabs();
            updateSnapshotButtons();
        }

        console.log('Gear UI updated for new language');
    };

    // --- 9. 数据辅助函数 ---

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

    // --- 10. UI修复函数 ---

    /**
     * 修复UI元素显示问题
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

    // --- 11. 应用初始化 ---

    /**
     * 初始化应用
     */
    function initializeApp() {
        console.log('Starting gear simulator initialization...');

        // 加载数据
        loadDataFromLocalStorage();

        // 初始化当前方案状态
        const currentScheme = state.schemes[state.currentScheme];
        state.ownedMaterials = {
            ...currentScheme.ownedMaterials
        };
        state.usedMaterials = {
            ...currentScheme.usedMaterials
        };
        state.selectedLevels = {
            ...currentScheme.selectedLevels
        };

        // 立即显示基础UI
        updateSchemeTabs();
        updateSnapshotButtons();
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
                    saveCurrentScheme();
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

    // --- 12. 调试工具 ---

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
            resetAllSchemes();
            location.reload();
        },
        addMaterials: (material, amount) => {
            state.ownedMaterials[material] = (state.ownedMaterials[material] || 0) + amount;
            saveCurrentScheme();
            if (state.selectedGearId) updateRequiredMaterialsForSelectedGear();
            console.log('Added', amount, material);
        },
        fixUI: () => {
            fixUIElements();
            console.log('UI manually fixed');
        },
        switchScheme: (schemeId) => {
            switchScheme(schemeId);
        },
        exportCurrentScheme: () => {
            return exportCurrentScheme();
        },
        copyScheme: (sourceId, targetId) => {
            if (state.schemes[sourceId] && state.schemes[targetId]) {
                state.schemes[targetId] = JSON.parse(JSON.stringify(state.schemes[sourceId]));
                state.schemes[targetId].name += ' (副本)';
                saveAllDataToLocalStorage();
                updateSchemeTabs();
                console.log('Scheme copied from', sourceId, 'to', targetId);
            }
        }
    };

    // --- 启动应用 ---
    initializeApp();
});