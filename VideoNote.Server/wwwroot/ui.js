// Set the theme before CSS loads, including on a direct visit to a report.
window.videoNote = {
    currentTheme() { return document.documentElement.dataset.theme; },
    theme(value) {
        try {
            if (value) localStorage.setItem("videonote.theme", value);
            else value = localStorage.getItem("videonote.theme");
        } catch { /* Private browsing may disable storage. */ }
        document.documentElement.dataset.theme = value === "dark" ? "dark" : "light";
    },
    scrollPosition() { return window.scrollY; },
    revealTab(tabs, chat, reportScroll) {
        if (!tabs?.offsetWidth) return;
        if (chat) {
            // A sticky tab bar can already be pinned above a long report.
            const rail = tabs.nextElementSibling.querySelector(".chat-rail");
            window.scrollBy(0, rail.getBoundingClientRect().top - tabs.offsetHeight - 20);
            const history = rail.querySelector(".chat-scroll");
            if (history && !history.dataset.opened) {
                history.scrollTop = history.scrollHeight;
                history.dataset.opened = "true";
            }
        } else {
            window.scrollTo(0, reportScroll);
        }
    },
    show(dialog) { dialog.showModal(); },
    close(dialog) { dialog.close(); },
    focus(id) {
        const el = document.getElementById(id);
        el?.scrollIntoView({block: "center"});
        el?.focus({preventScroll:true});
    }
};
videoNote.theme();
