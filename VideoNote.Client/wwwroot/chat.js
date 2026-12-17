// 聊天滚动辅助：仅当用户本就停留在底部附近时才跟随新内容滚动，回看历史时不打断。
export function pinBottom(el, force) {
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (force || distance < 200) el.scrollTop = el.scrollHeight;
}
