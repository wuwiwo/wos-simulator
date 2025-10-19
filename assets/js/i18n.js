/**
 * ====================================
 * i18n.js - 反混淆与注释版
 * ====================================
 * 功能: 网站国际化和语言切换器
 */

// 等待整个 HTML 文档加载完成后执行
document.addEventListener('DOMContentLoaded', () => {

    // 1. 获取语言选择器元素 (通常是一个 <select> 下拉菜单)
    const langSelector = document.getElementById('lang-selector');

    // 如果页面上没有这个元素，则脚本不执行任何操作
    if (!langSelector) {
        return;
    }

    /**
     * 异步加载并应用翻译文件
     * @param {string} langCode - 语言代码 (例如 'en', 'es', 'zh')
     */
    const loadAndApplyTranslations = async (langCode) => {
        try {
            // 2. 根据语言代码构建 JSON 文件的路径并使用 fetch API 获取文件
            const response = await fetch(`assets/data/${langCode}.json`);
            
            // 如果文件加载失败 (例如 404 Not Found)，则抛出错误
            if (!response.ok) {
                throw new Error(`Could not load translation file for: ${langCode}`);
            }

            // 将获取到的文件响应体解析为 JSON 对象
            const translations = await response.json();

            // 3. 将翻译内容存储在全局的 window.translations 对象上
            // 这样做可以让网站的其他脚本 (如 gears.js, charms.js) 也能访问到这些翻译文本
            window.translations = translations;

            // 4. 查找所有带有 [data-i18n] 自定义属性的 HTML 元素
            document.querySelectorAll('[data-i18n]').forEach(element => {
                // 获取 data-i18n 属性的值，这个值就是翻译文件中的键 (key)
                const key = element.getAttribute('data-i18n');
                
                // 如果在翻译文件中找到了对应的键，则更新该元素的文本内容
                if (translations[key]) {
                    element.textContent = translations[key];
                }
            });
            
            // 5. 调用全局回调函数（如果存在）
            // 这是一个非常关键的步骤，用于通知其他复杂模块（如模拟器）语言已更改，
            // 以便它们可以执行自己内部的UI文本更新。
            if (typeof window.onLanguageChange === 'function') {
                window.onLanguageChange();
            }

        } catch (error) {
            console.error('Failed to load or apply translations:', error);
        }
    };

    /**
     * 设置并激活指定的语言
     * @param {string} langCode - 要设置的语言代码
     */
    const setLanguage = (langCode) => {
        // 6. 将用户选择的语言保存到浏览器的 localStorage 中，以便下次访问时“记住”用户的选择
        localStorage.setItem('language', langCode);
        
        // 更新下拉菜单自身的显示值，使其与当前激活的语言保持同步
        langSelector.value = langCode;
        
        // 调用核心函数来加载并应用新的语言文件
        loadAndApplyTranslations(langCode);
    };

    // 7. 为语言选择器的 'change' 事件添加监听器
    // 当用户在下拉菜单中选择一个新语言时，此事件会触发
    langSelector.addEventListener('change', (event) => {
        const newLang = event.target.value;
        setLanguage(newLang);
    });

    // 8. 初始化流程
    // 在页面首次加载时，确定要使用的语言：
    // 首先尝试从 localStorage 获取之前保存的语言，如果不存在，则默认使用 'en' (英语)
    const initialLanguage = localStorage.getItem('language') || 'en';
    
    // 使用获取到的初始语言来设置整个页面
    setLanguage(initialLanguage);
});