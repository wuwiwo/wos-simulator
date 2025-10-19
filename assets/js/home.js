/**
 * ====================================
 * home.js - 反混淆与注释版
 * ====================================
 * 功能: 点击复制文本到剪贴板
 */

// 等待整个 HTML 文档加载并解析完成后，再执行代码
document.addEventListener('DOMContentLoaded', () => {

    // 1. 获取页面中的三个关键元素
    const copyUsernameBtn = document.getElementById('copy-username-btn'); // “复制”按钮
    const copyFeedback = document.getElementById('copy-feedback');       // 用于显示“已复制！”等反馈信息的元素
    const usernameText = document.getElementById('username-text');       // 包含要被复制文本的元素

    // 2. 确保这三个元素都存在于页面上，以避免后续操作出错
    if (copyUsernameBtn && usernameText && copyFeedback) {
        
        // 3. 为“复制”按钮添加一个点击事件的监听器
        copyUsernameBtn.addEventListener('click', () => {
            
            // 获取 'username-text' 元素中的文本内容
            const textToCopy = usernameText.textContent;

            // 4. 使用现代浏览器的 Clipboard (剪贴板) API 来异步写入文本
            navigator.clipboard.writeText(textToCopy)
                .then(() => {
                    // --- 5. 如果复制成功 ---
                    
                    // 尝试从一个全局的 translations 对象中获取多语言的成功提示，如果找不到，则使用默认值 "Copied!"
                    const successMessage = window.translations?.popup_copied || 'Copied!';
                    
                    // 将反馈元素的文本设置为成功提示
                    copyFeedback.textContent = successMessage;
                    
                    // 给反馈元素添加 'visible' CSS 类，使其显示出来
                    copyFeedback.classList.add('visible');
                    copyFeedback.classList.remove('failed'); // 确保移除失败样式

                    // 设置一个 2000 毫秒 (2秒) 的延时
                    setTimeout(() => {
                        // 2秒后，移除 'visible' CSS 类，让反馈信息消失
                        copyFeedback.classList.remove('visible');
                    }, 2000); // 原始代码中的 0x7d0 等于 2000
                })
                .catch(err => {
                    // --- 6. 如果复制失败 ---
                    
                    // 在浏览器的开发者控制台中打印错误信息
                    console.error('Gagal menyalin username: ', err); // "Gagal menyalin username" 意为 "复制用户名失败"

                    // 尝试获取多语言的失败提示，如果找不到，则使用默认值 "Failed!"
                    const errorMessage = window.translations?.popup_failed || 'Failed!';

                    // 将反馈元素的文本设置为失败提示
                    copyFeedback.textContent = errorMessage;
                    
                    // 添加 'visible' 和 'failed' CSS 类，使其以失败的样式显示 2 秒
                    copyFeedback.classList.add('visible', 'failed');
                    setTimeout(() => {
                        copyFeedback.classList.remove('visible');
                    }, 2000);
                });
        });
    }
});