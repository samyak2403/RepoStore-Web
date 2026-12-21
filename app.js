// app.js — RepoStore App Store-style details page

document.addEventListener('DOMContentLoaded', () => {
    const CATALOG_URL = 'https://raw.githubusercontent.com/samyak2403/awesome-repostore/main/catalog/categories/all.json';
    const GH_API = 'https://api.github.com';

    const stateEl = document.getElementById('app-state');
    const contentEl = document.getElementById('app-content');

    if (!stateEl || !contentEl) return;

    function isSafeHttpsUrl(value) {
        try {
            const url = new URL(value);
            return url.protocol === 'https:';
        } catch {
            return false;
        }
    }

    function formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return String(num || 0);
    }

    function formatBytes(bytes) {
        const n = Number(bytes);
        if (!Number.isFinite(n) || n <= 0) return '—';
        if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
        if (n >= 1024) return Math.round(n / 1024) + ' KB';
        return n + ' B';
    }

    function formatDate(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function formatLabel(slug) {
        return String(slug || '')
            .replace(/[-_]+/g, ' ')
            .replace(/\b\w/g, c => c.toUpperCase());
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function showError(message, repoParam) {
        stateEl.textContent = '';
        stateEl.hidden = false;
        contentEl.hidden = true;

        const icon = el('i', 'fa-solid fa-triangle-exclamation');
        const msg = el('span', '', message);
        stateEl.appendChild(icon);
        stateEl.appendChild(msg);

        if (repoParam) {
            const checkLink = el('a', 'btn btn-secondary', 'Check compatibility');
            checkLink.href = `check.html?repo=${encodeURIComponent(repoParam)}`;
            stateEl.appendChild(checkLink);
        }
    }

    function renderBadges(app) {
        const badgesEl = document.getElementById('app-badges');
        badgesEl.textContent = '';

        const sec = app.apkSecurity || {};
        if (sec.verified === true) {
            const badge = el('span', 'app-pill verified');
            badge.appendChild(el('i', 'fa-solid fa-circle-check'));
            badge.appendChild(document.createTextNode(' Verified APK'));
            badgesEl.appendChild(badge);
        } else if (sec.signed === true) {
            const badge = el('span', 'app-pill signed');
            badge.appendChild(el('i', 'fa-solid fa-signature'));
            badge.appendChild(document.createTextNode(' Signed APK'));
            badgesEl.appendChild(badge);
        }

        const categories = Array.isArray(app.categories) ? app.categories : [];
        categories.slice(0, 3).forEach(cat => {
            badgesEl.appendChild(el('span', 'app-pill', formatLabel(cat)));
        });
    }

    function getRepoStoreAppUrl(app) {
        const downloadPage = new URL('index.html#download', location.href).href;
        const isAndroid = /Android/i.test(navigator.userAgent);
        if (!isAndroid || !app.fullName || !app.fullName.includes('/')) {
            return downloadPage;
        }
        const [owner, repo] = app.fullName.split('/');
        return (
            'intent://#Intent;' +
            'package=com.samyak.repostore;' +
            'action=android.intent.action.MAIN;' +
            'category=android.intent.category.LAUNCHER;' +
            `S.detail_owner=${encodeURIComponent(owner)};` +
            `S.detail_repo=${encodeURIComponent(repo)};` +
            `S.browser_fallback_url=${encodeURIComponent(downloadPage)};` +
            'end'
        );
    }

    function renderActions(app) {
        const actionsEl = document.getElementById('app-actions');
        actionsEl.textContent = '';

        const openInRepoStore = el('a', 'btn btn-primary');
        openInRepoStore.href = getRepoStoreAppUrl(app);
        const icon = document.createElement('img');
        icon.src = 'images/icon.png';
        icon.alt = '';
        icon.className = 'app-btn-icon';
        openInRepoStore.appendChild(icon);
        openInRepoStore.appendChild(document.createTextNode(' Get on RepoStore'));
        actionsEl.appendChild(openInRepoStore);

        if (app.htmlUrl && isSafeHttpsUrl(app.htmlUrl)) {
            const gh = el('a', 'btn btn-secondary');
            gh.href = app.htmlUrl;
            gh.target = '_blank';
            gh.rel = 'noopener noreferrer';
            gh.appendChild(el('i', 'fa-brands fa-github'));
            gh.appendChild(document.createTextNode(' Source Code'));
            actionsEl.appendChild(gh);
        }

        if (app.fullName) {
            const check = el('a', 'btn btn-outline');
            check.href = `check.html?repo=${encodeURIComponent(app.fullName)}`;
            check.appendChild(el('i', 'fa-solid fa-stethoscope'));
            check.appendChild(document.createTextNode(' Check Repo'));
            actionsEl.appendChild(check);
        }
    }

    function renderMetrics(app) {
        const metricsEl = document.getElementById('app-metrics');
        metricsEl.textContent = '';

        const apk = app.androidApk || {};
        const items = [
            { icon: 'fa-solid fa-star', value: formatNumber(app.stargazersCount || 0), label: 'Stars' },
            { icon: 'fa-solid fa-download', value: formatNumber(app.downloadCount || 0), label: 'Downloads' },
            { icon: 'fa-solid fa-code-fork', value: formatNumber(app.forksCount || 0), label: 'Forks' },
            { icon: 'fa-solid fa-tag', value: apk.tag || '—', label: app.releaseRecencyText || 'Latest release' }
        ];

        items.forEach(item => {
            const card = el('div', 'app-metric-card');
            card.appendChild(el('i', item.icon));
            card.appendChild(el('strong', '', item.value));
            card.appendChild(el('span', '', item.label));
            metricsEl.appendChild(card);
        });
    }

    function renderSecurity(app) {
        const container = document.getElementById('app-security');
        container.textContent = '';

        const sec = app.apkSecurity || {};
        const rows = [];

        const statusText = sec.verified === true
            ? 'Verified & Signed'
            : sec.status
                ? formatLabel(sec.status)
                : 'Not scanned';
        rows.push({ label: 'Status', value: statusText });

        if (Array.isArray(sec.signatureSchemes) && sec.signatureSchemes.length > 0) {
            rows.push({ label: 'Signatures', value: sec.signatureSchemes.join(', ') });
        }

        if (typeof sec.trackerCount === 'number') {
            rows.push({
                label: 'Trackers',
                value: sec.trackerCount === 0 ? '0 detected' : `${sec.trackerCount} detected`
            });
        }

        if (Array.isArray(sec.adModules) && sec.adModules.length > 0) {
            rows.push({ label: 'Ad SDKs', value: sec.adModules.join(', ') });
        }
        if (Array.isArray(sec.analyticsModules) && sec.analyticsModules.length > 0) {
            rows.push({ label: 'Analytics SDKs', value: sec.analyticsModules.join(', ') });
        }
        if (Array.isArray(sec.paymentModules) && sec.paymentModules.length > 0) {
            rows.push({ label: 'Payment SDKs', value: sec.paymentModules.join(', ') });
        }

        if (sec.vtDetected !== null && sec.vtDetected !== undefined) {
            rows.push({ label: 'VirusTotal', value: String(sec.vtDetected) + ' detections' });
        }
        if (sec.checkedAt) {
            rows.push({ label: 'Scanned', value: formatDate(sec.checkedAt) });
        }

        const list = el('dl', 'app-info-list');
        rows.forEach(r => {
            const row = el('div', 'app-info-row');
            row.appendChild(el('dt', '', r.label));
            row.appendChild(el('dd', '', r.value));
            list.appendChild(row);
        });
        container.appendChild(list);

        if (sec.sha256) {
            const shaBox = el('div', 'app-sha-box');
            shaBox.appendChild(el('span', 'app-sha-label', 'SHA-256'));
            shaBox.appendChild(el('code', 'app-sha-value', sec.sha256));
            const copyBtn = el('button', 'btn btn-secondary app-sha-copy', 'Copy SHA-256');
            copyBtn.type = 'button';
            copyBtn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(sec.sha256);
                    copyBtn.textContent = 'Copied!';
                    setTimeout(() => { copyBtn.textContent = 'Copy SHA-256'; }, 1600);
                } catch {
                    window.prompt('Copy SHA-256:', sec.sha256);
                }
            });
            shaBox.appendChild(copyBtn);
            container.appendChild(shaBox);
        }

        if (sec.vtPermalink && isSafeHttpsUrl(sec.vtPermalink)) {
            const vtLink = el('a', 'app-inline-link', 'View VirusTotal report →');
            vtLink.href = sec.vtPermalink;
            vtLink.target = '_blank';
            vtLink.rel = 'noopener noreferrer';
            container.appendChild(vtLink);
        }
    }

    function renderInfoList(app, extraLicense) {
        const list = document.getElementById('app-info-list');
        list.textContent = '';

        const apk = app.androidApk || {};
        const rows = [
            { label: 'Repository', value: app.fullName || '—' },
            { label: 'APK file', value: apk.fileName || '—' },
            { label: 'APK size', value: apk.size ? formatBytes(apk.size) : '—' },
            { label: 'Language', value: app.language || '—' },
            { label: 'License', value: extraLicense || 'See GitHub' },
            { label: 'Open issues', value: formatNumber(app.openIssuesCount || 0) },
            { label: 'Updated', value: formatDate(app.updatedAt) },
            { label: 'Created', value: formatDate(app.createdAt) }
        ];

        rows.forEach(r => {
            const row = el('div', 'app-info-row');
            row.appendChild(el('dt', '', r.label));
            row.appendChild(el('dd', '', r.value));
            list.appendChild(row);
        });
    }

    function renderRelated(app, allApps) {
        const section = document.getElementById('app-related-section');
        const grid = document.getElementById('app-related-grid');
        grid.textContent = '';

        const appCats = Array.isArray(app.categories)
            ? app.categories.filter(c => c !== 'trending' && c !== 'new-releases' && c !== 'most-popular')
            : [];
        const targetCat = appCats[0];

        let related = allApps.filter(other => {
            if (!other || other.fullName === app.fullName) return false;
            if (!targetCat) return true;
            return Array.isArray(other.categories) && other.categories.includes(targetCat);
        });

        related = related.slice(0, 6);
        if (related.length === 0) {
            section.hidden = true;
            return;
        }

        related.forEach(other => {
            const card = el('a', 'app-related-card');
            card.href = `app.html?repo=${encodeURIComponent(other.fullName)}`;

            const img = document.createElement('img');
            img.alt = other.name;
            img.loading = 'lazy';
            const fallback = other.owner && other.owner.avatarUrl && isSafeHttpsUrl(other.owner.avatarUrl)
                ? other.owner.avatarUrl
                : 'images/icon.png';
            img.src = (other.iconUrl && isSafeHttpsUrl(other.iconUrl)) ? other.iconUrl : fallback;
            img.addEventListener('error', () => {
                if (img.src !== fallback) img.src = fallback;
            });

            const info = el('div', 'app-related-info');
            info.appendChild(el('strong', '', other.name));
            info.appendChild(el('span', '', `${formatNumber(other.stargazersCount || 0)} stars`));

            card.appendChild(img);
            card.appendChild(info);
            grid.appendChild(card);
        });

        section.hidden = false;
    }

    function renderApp(app, allApps) {
        document.title = `${app.name} - RepoStore`;

        const iconEl = document.getElementById('app-icon');
        const fallbackAvatar = app.owner && app.owner.avatarUrl && isSafeHttpsUrl(app.owner.avatarUrl)
            ? app.owner.avatarUrl
            : 'images/icon.png';
        iconEl.alt = `${app.name} icon`;
        iconEl.src = (app.iconUrl && isSafeHttpsUrl(app.iconUrl)) ? app.iconUrl : fallbackAvatar;
        iconEl.addEventListener('error', () => {
            if (iconEl.src !== fallbackAvatar) iconEl.src = fallbackAvatar;
        });

        document.getElementById('app-name').textContent = app.name;

        const devEl = document.getElementById('app-developer');
        const login = (app.owner && app.owner.login) || (app.fullName ? app.fullName.split('/')[0] : 'Developer');
        devEl.textContent = login;
        devEl.href = `https://github.com/${encodeURIComponent(login)}`;

        const desc = app.description || 'Open-source Android app available on GitHub Releases.';
        document.getElementById('app-description').textContent = desc;
        document.getElementById('app-about-text').textContent = desc;

        const topicsEl = document.getElementById('app-topics');
        topicsEl.textContent = '';
        const topics = Array.isArray(app.topics) ? app.topics : [];
        topics.slice(0, 12).forEach(topic => {
            topicsEl.appendChild(el('span', 'app-chip', topic));
        });

        const apk = app.androidApk || {};
        const relMetaEl = document.getElementById('app-release-meta');
        relMetaEl.textContent = '';
        const relParts = [
            apk.tag ? `Version ${apk.tag}` : 'Latest release',
            apk.publishedAt ? formatDate(apk.publishedAt) : null,
            app.releaseRecencyText || null
        ].filter(Boolean);
        relMetaEl.textContent = relParts.join(' · ');

        renderBadges(app);
        renderActions(app);
        renderMetrics(app);
        renderSecurity(app);
        renderInfoList(app, null);
        renderRelated(app, allApps);

        stateEl.hidden = true;
        contentEl.hidden = false;

        // Best-effort enrichment from GitHub API (screenshots, release notes, license).
        enrichFromGitHub(app);
    }

    async function enrichFromGitHub(app) {
        if (!app.fullName) return;
        const [repoRes, relRes, shotsRes] = await Promise.all([
            fetch(`${GH_API}/repos/${app.fullName}`).catch(() => null),
            fetch(`${GH_API}/repos/${app.fullName}/releases/latest`).catch(() => null),
            fetch(`${GH_API}/repos/${app.fullName}/contents/screenshots`).catch(() => null)
        ]);

        if (repoRes && repoRes.ok) {
            try {
                const repoData = await repoRes.json();
                const licenseName = repoData.license && (repoData.license.spdx_id || repoData.license.name);
                if (licenseName && licenseName !== 'NOASSERTION') {
                    renderInfoList(app, licenseName);
                }
            } catch { /* ignore */ }
        }

        if (relRes && relRes.ok) {
            try {
                const relData = await relRes.json();
                if (relData.body && relData.body.trim()) {
                    const notesEl = document.getElementById('app-release-notes');
                    notesEl.textContent = relData.body.trim().slice(0, 2400);
                    notesEl.hidden = false;
                }
            } catch { /* ignore */ }
        }

        if (shotsRes && shotsRes.ok) {
            try {
                const contents = await shotsRes.json();
                const imgs = Array.isArray(contents)
                    ? contents.filter(f => f.type === 'file' && /\.(png|jpe?g|webp|gif)$/i.test(f.name) && isSafeHttpsUrl(f.download_url))
                    : [];
                if (imgs.length > 0) {
                    const section = document.getElementById('app-screenshots-section');
                    const strip = document.getElementById('app-screenshots');
                    strip.textContent = '';
                    imgs.slice(0, 8).forEach(f => {
                        const img = document.createElement('img');
                        img.src = f.download_url;
                        img.alt = `${app.name} screenshot`;
                        img.loading = 'lazy';
                        strip.appendChild(img);
                    });
                    section.hidden = false;
                }
            } catch { /* ignore */ }
        }
    }

    const params = new URLSearchParams(location.search);
    const repoParam = (params.get('repo') || '').trim();

    if (!repoParam || !/^[\w.-]+\/[\w.-]+$/.test(repoParam)) {
        showError('Missing or invalid app repository. Open any app from the RepoStore infinity loop.');
        return;
    }

    fetch(CATALOG_URL, { cache: 'no-cache' })
        .then(res => {
            if (!res.ok) throw new Error('Catalog fetch failed');
            return res.json();
        })
        .then(data => {
            const allApps = Array.isArray(data.repositories) ? data.repositories : [];
            const match = allApps.find(r => r && r.fullName && r.fullName.toLowerCase() === repoParam.toLowerCase());
            if (!match) {
                showError(`"${repoParam}" was not found in awesome-repostore.`, repoParam);
                return;
            }
            renderApp(match, allApps);
        })
        .catch(() => {
            showError('Could not load the awesome-repostore catalog right now. Please try again.', repoParam);
        });
});
