// Shared navigation for the directory and the About page.
(() => {
    'use strict';

    const params = new URLSearchParams(location.search);
    const list = params.get('view') === 'list';

    // Keep the selected directory view when going to About and back.
    if (document.querySelector('.about-page')) {
        document.querySelectorAll('.about-page a[data-directory]').forEach(link => {
            link.search = list ? '?view=list' : '';
        });
        if (/Mac|iPhone|iPad/.test(navigator.platform)) {
            document.querySelector('[data-modifier]').textContent = '⌘';
        }
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('copyright-year').textContent = new Date().getFullYear();

        const viewLinks = document.querySelectorAll('.language-switcher a, .logo-env .logo a, a[href="about.html"]');
        // The About page links directly to section anchors.
        const target = document.querySelector('.main-content h4 i:target');
        if (target) {
            const item = document.querySelector(`#main-menu a[href="#${CSS.escape(target.id)}"]`);
            item?.closest('li')?.classList.add('active');
            item?.closest('#main-menu > li')?.classList.add('active');
        }

        const en = document.documentElement.lang === 'en';
        const t = (cn, english) => en ? english : cn;
        const content = document.querySelector('.main-content');
        const toolbar = content.querySelector('.user-info-navbar');
        const menu = document.getElementById('main-menu');
        const hint = t('搜索网站或分类', 'Search sites or categories');
        const layout = t('显示方式', 'Layout');
        const cardsLabel = t('卡片视图', 'Grid view');
        const listLabel = t('列表视图', 'List view');

        toolbar.insertAdjacentHTML('afterbegin', `
            <form role="search" class="site-search">
                <i class="linecons-search" aria-hidden="true"></i>
                <input type="search" autocomplete="off" aria-label="${hint}" placeholder="${hint}">
                <kbd>${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
            </form>
            <div class="layout-switch" role="group" aria-label="${layout}">
                <button type="button" data-layout="list" aria-label="${listLabel}" title="${listLabel}">
                    <i class="fa-list-ul" aria-hidden="true"></i>
                </button>
                <button type="button" data-layout="grid" aria-label="${cardsLabel}" title="${cardsLabel}">
                    <i class="fa-th-large" aria-hidden="true"></i>
                </button>
            </div>`);

        const form = toolbar.querySelector('.site-search');
        const input = form.querySelector('input');
        const buttons = toolbar.querySelectorAll('[data-layout]');
        const status = document.createElement('p');
        status.className = 'search-status';
        status.setAttribute('role', 'status');
        toolbar.after(status);

        function setLayout(value) {
            content.classList.toggle('list-view', value === 'list');
            buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.layout === value));
            viewLinks.forEach(link => {
                link.search = value === 'list' ? '?view=list' : '';
            });
        }
        setLayout(list ? 'list' : 'grid');
        buttons.forEach(button => button.addEventListener('click', () => {
            const value = button.dataset.layout;
            setLayout(value);
            if (/^https?:$/.test(location.protocol)) {
                const url = new URL(location.href);
                if (value === 'list') url.searchParams.set('view', 'list');
                else url.searchParams.delete('view');
                history.replaceState(history.state, '', url);
            }
        }));

        // Build the index from existing cards so adding or moving a site only requires editing the HTML.
        const normalize = text => text.toLowerCase().replace(/\s+/g, '');
        const groups = Array.from(content.querySelectorAll('h4.text-gray'), heading => {
            const row = heading.nextElementSibling;
            const anchor = heading.querySelector('i').id;
            const link = menu.querySelector(`a[href="#${CSS.escape(anchor)}"]`);
            const group = link?.closest('#main-menu > li')?.querySelector('.title');
            const name = heading.textContent.trim();
            const entries = Array.from(row.querySelectorAll('.box2'), card => {
                const title = card.querySelector('.xe-user-name');
                const fields = [name, group?.textContent || '', title.textContent, card.querySelector('p').textContent,
                    title.getAttribute('aria-label') || '', title.dataset.aliases || ''];
                return {
                    column: card.parentElement,
                    text: fields.map(normalize).join(' '),
                    url: normalize(card.dataset.originalTitle || '')
                };
            });
            if (link) {
                link.title = link.textContent.trim();
                link.dataset.count = entries.length;
            }
            return {heading, row, entries};
        });

        function filter() {
            const query = normalize(input.value);
            let count = 0;
            for (const {heading, row, entries} of groups) {
                let matches = 0;
                for (const {column, text, url} of entries) {
                    const matchUrl = /[./]/.test(query) && url.includes(query);
                    column.hidden = !text.includes(query) && !matchUrl;
                    if (!column.hidden) matches++;
                }
                row.hidden = heading.hidden = matches === 0;
                count += matches;
            }
            menu.classList.toggle('searching', Boolean(query));
            status.textContent = !query ? '' : count
                ? t(`找到 ${count} 个网站`, `${count} matching sites`)
                : t('没有找到匹配的网站，试试其他关键词。', 'No sites found. Try a different search.');
        }

        input.addEventListener('input', filter);
        form.addEventListener('submit', event => {
            event.preventDefault();
            if (normalize(input.value)) content.querySelector('.col-sm-3:not([hidden]) .xe-user-name')?.click();
        });
        document.addEventListener('keydown', event => {
            if (event.isComposing) return;
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                window.scrollTo(0, 0);
                input.select();
                input.focus();
            }
            if (event.key === 'Escape' && document.activeElement === input) {
                input.value = '';
                filter();
                input.blur();
            }
        });

        // Reveal any hidden anchor before the original smooth-scroll handler measures its position.
        menu.addEventListener('click', event => {
            if (input.value && event.target.closest('a.smooth')) {
                input.value = '';
                filter();
            }
        }, true);
    });
})();
