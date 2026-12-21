// script.js

document.addEventListener('DOMContentLoaded', () => {

    /**
     * Dark Mode Toggle
     */
    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeIcon = themeToggleBtn.querySelector('i');

    // Check for saved user preference, if any, on load of the website
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme) {
        document.documentElement.setAttribute('data-theme', currentTheme);
        if (currentTheme === 'dark') {
            themeIcon.classList.replace('fa-moon', 'fa-sun');
        }
    } else {
        // default to light, or user's system preference
        const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
        if (prefersDarkScheme.matches) {
            document.documentElement.setAttribute('data-theme', 'dark');
            themeIcon.classList.replace('fa-moon', 'fa-sun');
            localStorage.setItem('theme', 'dark');
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        let theme = document.documentElement.getAttribute('data-theme');
        if (theme === 'dark') {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            themeIcon.classList.replace('fa-sun', 'fa-moon');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            themeIcon.classList.replace('fa-moon', 'fa-sun');
        }
    });

    /**
     * Mobile Menu Toggle
     */
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (mobileMenuBtn && mobileMenu) {
        const menuIcon = mobileMenuBtn.querySelector('i');

        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('active');
            if (mobileMenu.classList.contains('active')) {
                menuIcon.classList.replace('fa-bars', 'fa-xmark');
            } else {
                menuIcon.classList.replace('fa-xmark', 'fa-bars');
            }
        });

        // Close mobile menu on link click
        const mobileLinks = mobileMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('active');
                menuIcon.classList.replace('fa-xmark', 'fa-bars');
            });
        });
    }

    /**
     * Navbar scroll effect
     */
    const navbar = document.querySelector('.navbar');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    /**
     * Intersection Observer for scroll animations (Reveal effect)
     */
    const reveals = document.querySelectorAll('.reveal');

    const revealOptions = {
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px"
    };

    const revealOnScroll = new IntersectionObserver(function (entries, observer) {
        entries.forEach(entry => {
            if (!entry.isIntersecting) {
                return;
            } else {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, revealOptions);

    reveals.forEach(reveal => {
        revealOnScroll.observe(reveal);
    });

    /**
     * Fetch GitHub Stats (Stars, Downloads, Forks)
     */
    const REPO_OWNER = 'samyak2403';
    const REPO_NAME = 'RepoStore';

    function formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    }

    // Load a downloads count from a local stats file, falling back to a
    // built-in value if the file can't be read (e.g. opened via file://).
    function loadLocalDownloads(url, fallback) {
        return fetch(url, { cache: 'no-cache' })
            .then(res => (res.ok ? res.json() : Promise.reject(new Error('not ok'))))
            .then(data => {
                const n = Number(data.downloads);
                return Number.isFinite(n) ? n : fallback;
            })
            .catch(() => fallback);
    }

    function animateCount(element, target) {
        const duration = 1200;
        const start = 0;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(start + (target - start) * easeOut);
            element.textContent = formatNumber(current);
            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                element.textContent = formatNumber(target);
            }
        }
        requestAnimationFrame(update);
    }

    // Cached fallback from data/github-stats.json when api.github.com is rate-limited.
    let githubFallbackPromise = null;
    function loadGithubFallback() {
        if (!githubFallbackPromise) {
            githubFallbackPromise = fetch('data/github-stats.json', { cache: 'no-cache' })
                .then(res => (res.ok ? res.json() : Promise.reject(new Error('not ok'))))
                .catch(() => null);
        }
        return githubFallbackPromise;
    }

    function renderApkQr(apkUrl) {
        const qrContainer = document.getElementById('apk-qrcode');
        if (!apkUrl || !qrContainer || typeof QRCode === 'undefined' || qrContainer.childElementCount > 0) return;
        new QRCode(qrContainer, {
            text: apkUrl,
            width: 128,
            height: 128,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.L
        });
    }

    // Fetch repo info (stars + forks) only on pages that display them.
    const starsEl = document.getElementById('stars-count');
    const forksEl = document.getElementById('forks-count');
    if (starsEl || forksEl) {
        fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`)
            .then(res => {
                if (!res.ok) throw new Error('API rate limit or network error');
                return res.json();
            })
            .then(data => {
                if (starsEl && Number.isFinite(data.stargazers_count)) {
                    animateCount(starsEl, data.stargazers_count);
                }
                if (forksEl && Number.isFinite(data.forks_count)) {
                    animateCount(forksEl, data.forks_count);
                }
            })
            .catch(() => loadGithubFallback().then(fb => {
                if (starsEl) {
                    if (fb && Number.isFinite(Number(fb.stars))) animateCount(starsEl, Number(fb.stars));
                    else starsEl.textContent = '1.5K';
                }
                if (forksEl) {
                    if (fb && Number.isFinite(Number(fb.forks))) animateCount(forksEl, Number(fb.forks));
                    else forksEl.textContent = '—';
                }
            }));
    }

    // Fallback download counts (kept roughly in sync with data/*.json). Used
    // only when the local stat files can't be loaded.
    const FDROID_FALLBACK_COUNT = 46135;
    const IZZY_FALLBACK_COUNT = 38932;

    // Fetch GitHub release downloads (and the latest APK url for the QR code).
    // Falls back to data/github-stats.json if api.github.com fails or is rate-limited.
    function getGithubDownloads() {
        return fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases?per_page=100`)
            .then(res => {
                if (!res.ok) throw new Error('API rate limit or network error');
                return res.json();
            })
            .then(releases => {
                if (!Array.isArray(releases)) throw new Error('Invalid releases payload');
                let githubDownloads = 0;
                let latestApkUrl = null;

                releases.forEach((release, index) => {
                    (release.assets || []).forEach(asset => {
                        githubDownloads += asset.download_count;
                        if (index === 0 && asset.name.endsWith('.apk') && !latestApkUrl) {
                            latestApkUrl = asset.browser_download_url;
                        }
                    });
                });

                renderApkQr(latestApkUrl);
                return githubDownloads;
            })
            .catch(() => loadGithubFallback().then(fb => {
                if (fb) renderApkQr(fb.latestApkUrl);
                const n = fb ? Number(fb.downloads) : NaN;
                return Number.isFinite(n) ? n : 0;
            }));
    }

    // Combined total = GitHub + F-Droid + IzzyOnDroid downloads.
    const downloadsEl = document.getElementById('downloads-count');
    if (downloadsEl) {
        Promise.all([
            getGithubDownloads(),
            loadLocalDownloads('data/fdroid-stats.json', FDROID_FALLBACK_COUNT),
            loadLocalDownloads('data/izzy-stats.json', IZZY_FALLBACK_COUNT)
        ]).then(([github, fdroid, izzy]) => {
            animateCount(downloadsEl, github + fdroid + izzy);
        });
    }
    // Click animation for feature cards
    const featureCards = document.querySelectorAll('.feature-card');
    featureCards.forEach(card => {
        card.addEventListener('click', () => {
            card.classList.add('clicked');
            setTimeout(() => {
                card.classList.remove('clicked');
            }, 400); // match animation duration
        });
    });

    const ringGradients = [
        'linear-gradient(135deg, #3b82f6, #8b5cf6)',
        'linear-gradient(135deg, #ec4899, #8b5cf6)',
        'linear-gradient(135deg, #10b981, #3b82f6)',
        'linear-gradient(135deg, #f59e0b, #ef4444)',
        'linear-gradient(135deg, #06b6d4, #3b82f6)',
        'linear-gradient(135deg, #8b5cf6, #6366f1)',
        'linear-gradient(135deg, #f43f5e, #ec4899)',
        'linear-gradient(135deg, #14b8a6, #06b6d4)'
    ];

    function buildContributorCard(contributor, index) {
        const card = document.createElement('a');
        card.className = 'contributor-card';
        card.href = contributor.html_url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        card.setAttribute('aria-label', 'View ' + contributor.login + '\'s GitHub profile');

        const gradient = ringGradients[index % ringGradients.length];

        // Use safe DOM methods instead of innerHTML to prevent XSS
        const avatarWrapper = document.createElement('div');
        avatarWrapper.className = 'contributor-avatar-wrapper';
        avatarWrapper.style.background = gradient;

        const avatarImg = document.createElement('img');
        avatarImg.className = 'contributor-avatar';
        const avatarSep = contributor.avatar_url.includes('?') ? '&' : '?';
        avatarImg.src = contributor.avatar_url + avatarSep + 's=150';
        avatarImg.alt = contributor.login;
        avatarImg.loading = 'lazy';
        avatarWrapper.appendChild(avatarImg);

        const nameSpan = document.createElement('span');
        nameSpan.className = 'contributor-name';
        nameSpan.textContent = contributor.login;

        card.appendChild(avatarWrapper);
        card.appendChild(nameSpan);

        return card;
    }

    function populateMarquee(contributors) {
        const track = document.getElementById('contributors-track');
        if (!track || contributors.length === 0) return;

        track.innerHTML = '';
        contributors.forEach((c, i) => track.appendChild(buildContributorCard(c, i)));
        contributors.forEach((c, i) => track.appendChild(buildContributorCard(c, i)));
    }

    const contributorsTrack = document.getElementById('contributors-track');
    if (contributorsTrack) {
        function loadContributorsFallback() {
            return fetch('data/contributors.json', { cache: 'no-cache' })
                .then(res => (res.ok ? res.json() : Promise.reject(new Error('Fallback load failed'))))
                .then(contributors => {
                    if (Array.isArray(contributors) && contributors.length > 0) {
                        populateMarquee(contributors.filter(c => c.type === 'User'));
                    }
                })
                .catch(err => {
                    console.warn('Could not load fallback contributors:', err);
                });
        }

        fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contributors?per_page=100`)
            .then(res => {
                if (!res.ok) throw new Error('API rate limit or network error');
                return res.json();
            })
            .then(contributors => {
                const realContributors = Array.isArray(contributors)
                    ? contributors.filter(c => c.type === 'User')
                    : [];
                if (realContributors.length > 0) {
                    populateMarquee(realContributors);
                } else {
                    return loadContributorsFallback();
                }
            })
            .catch(() => loadContributorsFallback());
    }

    /**
     * Live Infinity Catalog (awesome-repostore)
     */
    const infinityViewport = document.getElementById('infinity-viewport');
    const infinityAppsEl = document.getElementById('infinity-apps');
    const infinityStatusEl = document.getElementById('infinity-status');

    if (infinityViewport && infinityAppsEl) {
        const CATALOG_URL = 'https://raw.githubusercontent.com/samyak2403/awesome-repostore/main/catalog/categories/all.json';
        const ORBIT_SLOTS = 20;

        function updateInfinityScale() {
            const width = infinityViewport.clientWidth || 960;
            const scale = Math.min(1, width / 960);
            infinityViewport.style.setProperty('--infinity-scale', scale.toFixed(4));
        }

        function isSafeHttpsUrl(value) {
            try {
                const url = new URL(value);
                return url.protocol === 'https:';
            } catch {
                return false;
            }
        }

        function getAppImageUrl(app) {
            if (app.iconUrl && isSafeHttpsUrl(app.iconUrl)) {
                return app.iconUrl;
            }
            const avatarUrl = app.owner && app.owner.avatarUrl;
            return avatarUrl && isSafeHttpsUrl(avatarUrl) ? avatarUrl : '';
        }

        function applyAppToChip(slot, app) {
            const starsText = `${formatNumber(app.stargazersCount || 0)} stars`;
            const repoSlug = app.fullName || '';
            slot.link.href = repoSlug
                ? `app.html?repo=${encodeURIComponent(repoSlug)}`
                : (isSafeHttpsUrl(app.htmlUrl) ? app.htmlUrl : 'https://github.com/samyak2403/awesome-repostore');
            slot.link.setAttribute('aria-label', `${app.name} (${starsText}) — view details`);

            const fallbackAvatar = app.owner && app.owner.avatarUrl && isSafeHttpsUrl(app.owner.avatarUrl)
                ? app.owner.avatarUrl
                : '';
            slot.fallbackAvatar = fallbackAvatar;
            slot.img.alt = app.name;
            slot.img.src = getAppImageUrl(app) || fallbackAvatar;

            slot.title.textContent = app.name;
            slot.meta.textContent = starsText;
        }

        function createInfinitySlot(index, total) {
            const link = document.createElement('a');
            link.className = 'infinity-app';
            link.style.setProperty('--i', String(index));
            link.style.setProperty('--total', String(total));

            const img = document.createElement('img');
            img.loading = 'eager';
            const tooltip = document.createElement('div');
            tooltip.className = 'infinity-tooltip';
            const title = document.createElement('strong');
            const meta = document.createElement('span');
            tooltip.appendChild(title);
            tooltip.appendChild(meta);

            link.appendChild(img);
            link.appendChild(tooltip);

            const slot = { link, img, title, meta, fallbackAvatar: '' };
            img.addEventListener('error', () => {
                if (slot.fallbackAvatar && img.src !== slot.fallbackAvatar) {
                    img.src = slot.fallbackAvatar;
                }
            });

            return slot;
        }

        const listedAppsEl = document.getElementById('listed-apps-count');
        const totalAppsEl = document.getElementById('catalog-total-apps');
        const totalCatsEl = document.getElementById('catalog-total-categories');
        const activeCountEl = document.getElementById('catalog-active-count');
        const categoriesEl = document.getElementById('catalog-categories');
        const listWrapEl = document.getElementById('catalog-list-wrap');
        const listGridEl = document.getElementById('catalog-list-grid');
        const showMoreBtn = document.getElementById('catalog-show-more');
        const LIST_PAGE_SIZE = 12;

        function formatCategoryLabel(slug) {
            return String(slug || '')
                .replace(/[-_]+/g, ' ')
                .replace(/\b\w/g, c => c.toUpperCase());
        }

        function buildCatalogCard(app) {
            const card = document.createElement('a');
            card.className = 'catalog-list-card';
            const repoSlug = app.fullName || '';
            card.href = repoSlug
                ? `app.html?repo=${encodeURIComponent(repoSlug)}`
                : (isSafeHttpsUrl(app.htmlUrl) ? app.htmlUrl : 'https://github.com/samyak2403/awesome-repostore');

            const fallbackAvatar = app.owner && app.owner.avatarUrl && isSafeHttpsUrl(app.owner.avatarUrl)
                ? app.owner.avatarUrl
                : 'images/icon.png';
            const img = document.createElement('img');
            img.src = getAppImageUrl(app) || fallbackAvatar;
            img.alt = app.name;
            img.loading = 'lazy';
            img.addEventListener('error', () => {
                if (img.src !== fallbackAvatar) img.src = fallbackAvatar;
            });

            const info = document.createElement('div');
            info.className = 'catalog-list-info';
            const name = document.createElement('strong');
            name.textContent = app.name;
            const meta = document.createElement('span');
            const langPart = app.language ? ` · ${app.language}` : '';
            meta.textContent = `${formatNumber(app.stargazersCount || 0)} stars${langPart}`;
            info.appendChild(name);
            info.appendChild(meta);

            card.appendChild(img);
            card.appendChild(info);
            return card;
        }

        updateInfinityScale();
        window.addEventListener('resize', updateInfinityScale);

        fetch(CATALOG_URL, { cache: 'no-cache' })
            .then(res => {
                if (!res.ok) throw new Error('Catalog fetch failed');
                return res.json();
            })
            .then(data => {
                const repos = Array.isArray(data.repositories) ? data.repositories : [];
                const allApps = repos.filter(r => r && r.name && getAppImageUrl(r));

                if (allApps.length === 0) {
                    throw new Error('No catalog apps found');
                }

                // Count every category across the full catalog.
                const categoryCounts = new Map();
                allApps.forEach(app => {
                    if (!Array.isArray(app.categories)) return;
                    const unique = new Set(app.categories);
                    unique.forEach(cat => {
                        if (cat) categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
                    });
                });
                const sortedCategories = Array.from(categoryCounts.entries())
                    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

                // Populate hero + section totals.
                if (listedAppsEl) animateCount(listedAppsEl, allApps.length);
                if (totalAppsEl) totalAppsEl.textContent = allApps.length.toLocaleString();
                if (totalCatsEl) totalCatsEl.textContent = sortedCategories.length.toLocaleString();

                let activeCategory = 'all';
                let activeApps = allApps;
                let visibleLimit = LIST_PAGE_SIZE;
                let nextIndex = 0;

                function updateStatus() {
                    if (!infinityStatusEl) return;
                    const current = ((nextIndex - 1 + activeApps.length) % activeApps.length) + 1;
                    const label = activeCategory === 'all'
                        ? `All ${activeApps.length.toLocaleString()} apps`
                        : `${formatCategoryLabel(activeCategory)} (${activeApps.length.toLocaleString()})`;
                    infinityStatusEl.textContent = `${label} · Running ${current.toLocaleString()}/${activeApps.length.toLocaleString()} from awesome-repostore`;
                }

                function renderOrbitSlots() {
                    const slotCount = Math.min(ORBIT_SLOTS, activeApps.length);
                    nextIndex = 0;
                    infinityAppsEl.textContent = '';

                    for (let i = 0; i < slotCount; i++) {
                        const slot = createInfinitySlot(i, slotCount);
                        applyAppToChip(slot, activeApps[nextIndex]);
                        nextIndex = (nextIndex + 1) % activeApps.length;

                        // Swap seamlessly to the next app each time a slot passes behind the center ∞ badge.
                        slot.link.addEventListener('animationiteration', () => {
                            applyAppToChip(slot, activeApps[nextIndex]);
                            nextIndex = (nextIndex + 1) % activeApps.length;
                            updateStatus();
                        });

                        infinityAppsEl.appendChild(slot.link);
                    }
                    updateStatus();
                }

                function renderAppList() {
                    if (!listWrapEl || !listGridEl) return;
                    listGridEl.textContent = '';
                    const slice = activeApps.slice(0, visibleLimit);
                    slice.forEach(app => listGridEl.appendChild(buildCatalogCard(app)));
                    listWrapEl.hidden = slice.length === 0;
                    if (showMoreBtn) {
                        const remaining = activeApps.length - visibleLimit;
                        showMoreBtn.hidden = remaining <= 0;
                        if (remaining > 0) {
                            showMoreBtn.textContent = `Show more apps (${remaining.toLocaleString()} remaining)`;
                        }
                    }
                }

                function selectCategory(slug) {
                    activeCategory = slug;
                    activeApps = slug === 'all'
                        ? allApps
                        : allApps.filter(app => Array.isArray(app.categories) && app.categories.includes(slug));
                    visibleLimit = LIST_PAGE_SIZE;

                    if (activeCountEl) activeCountEl.textContent = activeApps.length.toLocaleString();
                    if (categoriesEl) {
                        categoriesEl.querySelectorAll('.catalog-cat-pill').forEach(btn => {
                            const isActive = btn.dataset.category === slug;
                            btn.classList.toggle('active', isActive);
                            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                        });
                    }

                    renderOrbitSlots();
                    renderAppList();
                }

                if (categoriesEl) {
                    categoriesEl.textContent = '';
                    const entries = [['all', allApps.length], ...sortedCategories];
                    entries.forEach(([slug, count]) => {
                        const pill = document.createElement('button');
                        pill.type = 'button';
                        pill.className = 'catalog-cat-pill';
                        pill.dataset.category = slug;
                        pill.setAttribute('aria-pressed', 'false');

                        const label = document.createElement('span');
                        label.textContent = slug === 'all' ? 'All Apps' : formatCategoryLabel(slug);
                        const badge = document.createElement('span');
                        badge.className = 'catalog-cat-count';
                        badge.textContent = count.toLocaleString();

                        pill.appendChild(label);
                        pill.appendChild(badge);
                        pill.addEventListener('click', () => selectCategory(slug));
                        categoriesEl.appendChild(pill);
                    });
                }

                if (showMoreBtn) {
                    showMoreBtn.addEventListener('click', () => {
                        visibleLimit += LIST_PAGE_SIZE;
                        renderAppList();
                    });
                }

                selectCategory('all');
            })
            .catch(err => {
                console.warn('Could not fetch awesome-repostore catalog:', err);
                if (infinityStatusEl) {
                    infinityStatusEl.textContent = 'Live catalog temporarily unavailable';
                }
            });
    }

});
