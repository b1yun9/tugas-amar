/* ============================================
   INVENTARIS LAB JARINGAN TKJ - Amar Husein
   XII TKJ 2 (03)
   App Logic: CRUD, Live Clock, Filter, Sort, Pagination,
   Import/Export, Reset Data, Responsive Mobile Drawer,
   Context-Aware Visual Icons per Device & Category
   ============================================ */

(function () {
    'use strict';

    // ===== CONFIG =====
    const STORAGE_KEY = 'inventaris_lab_tkj_amar';
    const PER_PAGE = 10;

    // ===== STATE =====
    let data = [];
    let filteredData = [];
    let currentPage = 1;
    let sortField = '';
    let sortAsc = true;
    let selectedIds = new Set();
    let confirmCallback = null;
    let donutChart = null;

    // ===== DOM CACHE =====
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const dom = {
        appHeader: $('#appHeader'),
        liveClock: $('#liveClock'),
        hamburgerBtn: $('#hamburgerBtn'),
        hamburgerIcon: $('#hamburgerIcon'),
        mobileDrawer: $('#mobileDrawer'),
        globalSearch: $('#globalSearch'),
        globalSearchMobile: $('#globalSearchMobile'),

        // Header Buttons
        btnExportTop: $('#btnExportTop'),
        btnExportMobile: $('#btnExportMobile'),
        btnExportTable: $('#btnExportTable'),
        btnResetData: $('#btnResetData'),
        btnResetMobile: $('#btnResetMobile'),
        btnTambahAlatTop: $('#btnTambahAlatTop'),
        btnTambahAlatMobile: $('#btnTambahAlatMobile'),

        // Dashboard Stats
        totalPerangkat: $('#totalPerangkat'),
        totalBaik: $('#totalBaik'),
        totalKurangBaik: $('#totalKurangBaik'),
        totalRusak: $('#totalRusak'),
        pctBaik: $('#pctBaik'),
        pctKurangBaik: $('#pctKurangBaik'),
        pctRusak: $('#pctRusak'),
        countBaik: $('#countBaik'),
        countKurangBaik: $('#countKurangBaik'),
        countRusak: $('#countRusak'),
        chartCenterTotal: $('#chartCenterTotal'),
        barBaik: $('#barBaik'),
        barKurangBaik: $('#barKurangBaik'),
        barRusak: $('#barRusak'),
        kategoriGrid: $('#kategoriGrid'),

        // Inventaris Accordion & Form
        accordionForm: $('#accordionForm'),
        accordionToggle: $('#accordionToggle'),
        accordionTitle: $('#accordionTitle'),
        form: $('#formPerangkat'),
        editId: $('#editId'),
        namaAlat: $('#namaAlat'),
        kategori: $('#kategori'),
        kondisi: $('#kondisi'),
        merkBrand: $('#merkBrand'),
        nomorRak: $('#nomorRak'),
        tahunPengadaan: $('#tahunPengadaan'),
        jumlah: $('#jumlah'),
        btnSubmit: $('#btnSubmit'),
        btnBatal: $('#btnBatal'),

        // Table & Toolbar
        tableFilterCount: $('#tableFilterCount'),
        filterKategori: $('#filterKategori'),
        filterKondisi: $('#filterKondisi'),
        tableBody: $('#tableBody'),
        emptyState: $('#emptyState'),
        pagination: $('#pagination'),
        checkAll: $('#checkAll'),
        btnDeleteSelected: $('#btnDeleteSelected'),
        selectedCount: $('#selectedCount'),

        // Toast & Modal
        toastContainer: $('#toastContainer'),
        confirmModal: $('#confirmModal'),
        confirmTitle: $('#confirmTitle'),
        confirmMsg: $('#confirmMsg'),
        confirmCancel: $('#confirmCancel'),
        confirmOk: $('#confirmOk'),
    };

    // ===== CATEGORY REGISTRY & ITEM VISUALS (CONTEXT-AWARE) =====
    const categoryRegistry = {
        'Router': {
            icon: 'bi bi-router-fill',
            class: 'cat-router',
            badgeClass: 'badge-cat-router',
            label: 'Router'
        },
        'Switch': {
            icon: 'bi bi-hdd-network-fill',
            class: 'cat-switch',
            badgeClass: 'badge-cat-switch',
            label: 'Switch'
        },
        'Access Point': {
            icon: 'bi bi-wifi',
            class: 'cat-ap',
            badgeClass: 'badge-cat-ap',
            label: 'Access Point'
        },
        'Kabel & Konektor': {
            icon: 'bi bi-ethernet',
            class: 'cat-kabel',
            badgeClass: 'badge-cat-kabel',
            label: 'Kabel & Konektor'
        },
        'Komputer / PC': {
            icon: 'bi bi-pc-display',
            class: 'cat-pc',
            badgeClass: 'badge-cat-pc',
            label: 'Komputer / PC'
        },
        'Monitor': {
            icon: 'bi bi-display',
            class: 'cat-monitor',
            badgeClass: 'badge-cat-monitor',
            label: 'Monitor'
        },
        'Server': {
            icon: 'bi bi-hdd-rack-fill',
            class: 'cat-server',
            badgeClass: 'badge-cat-server',
            label: 'Server'
        },
        'Tools': {
            icon: 'bi bi-tools',
            class: 'cat-tools',
            badgeClass: 'badge-cat-tools',
            label: 'Tools'
        },
        'Lainnya': {
            icon: 'bi bi-box-seam',
            class: 'cat-lainnya',
            badgeClass: 'badge-cat-lainnya',
            label: 'Lainnya'
        }
    };

    function getCategoryMeta(cat) {
        return categoryRegistry[cat] || categoryRegistry['Lainnya'];
    }

    function getItemVisual(item) {
        const name = (item.namaAlat || '').toLowerCase();
        const cat = item.kategori || 'Lainnya';

        // 1. Precise contextual matching based on name keywords
        if (name.includes('crimping')) {
            return { icon: 'fa-solid fa-wrench', catClass: 'cat-tools', label: 'Crimping Tool' };
        }
        if (name.includes('tester')) {
            return { icon: 'fa-solid fa-gauge-high', catClass: 'cat-tools', label: 'LAN Tester' };
        }
        if (name.includes('konektor') || (name.includes('rj-45') && !name.includes('kabel')) || (name.includes('rj45') && !name.includes('kabel'))) {
            return { icon: 'fa-solid fa-plug', catClass: 'cat-kabel', label: 'Konektor RJ-45' };
        }
        if (name.includes('kabel') || name.includes('utp') || name.includes('stp') || name.includes('fiber') || name.includes('patch cord')) {
            return { icon: 'bi bi-ethernet', catClass: 'cat-kabel', label: 'Kabel Jaringan' };
        }
        if (name.includes('router') || (name.includes('mikrotik') && !name.includes('switch'))) {
            return { icon: 'bi bi-router-fill', catClass: 'cat-router', label: 'Router' };
        }
        if (name.includes('switch') || name.includes('hub')) {
            return { icon: 'bi bi-hdd-network-fill', catClass: 'cat-switch', label: 'Switch' };
        }
        if (name.includes('access point') || name.includes('ap ') || name.includes('archer') || name.includes('wireless') || name.includes('wifi')) {
            return { icon: 'bi bi-wifi', catClass: 'cat-ap', label: 'Access Point' };
        }
        if (name.includes('server') || name.includes('poweredge')) {
            return { icon: 'bi bi-hdd-rack-fill', catClass: 'cat-server', label: 'Server' };
        }
        if (name.includes('monitor') || name.includes('display') || name.includes('lcd') || name.includes('led')) {
            return { icon: 'bi bi-display', catClass: 'cat-monitor', label: 'Monitor' };
        }
        if (name.includes('pc') || name.includes('komputer') || name.includes('core i') || name.includes('ryzen') || name.includes('rakitan') || name.includes('desktop') || name.includes('laptop')) {
            return { icon: 'bi bi-pc-display', catClass: 'cat-pc', label: 'Komputer / PC' };
        }

        // 2. Fallback to category definition
        const meta = getCategoryMeta(cat);
        return {
            icon: meta.icon,
            catClass: meta.class,
            label: meta.label
        };
    }

    // ===== INIT =====
    async function init() {
        startLiveClock();
        loadData();
        if (data.length === 0) {
            await loadFromJSON();
        }
        populateFilterKategori();
        applyFilters();
        updateDashboard();
        bindEvents();
        dismissPreloader();
    }

    // ===== PRELOADER / SPLASH SCREEN DISMISSAL =====
    function dismissPreloader() {
        const preloader = document.getElementById('appPreloader');
        if (!preloader) {
            document.body.classList.add('loaded');
            return;
        }

        // Tampilkan animasi splash preloader 650ms agar animasi buka/reload terasa smooth dan hidup
        setTimeout(() => {
            preloader.classList.add('fade-out');
            document.body.classList.add('loaded');
            setTimeout(() => {
                preloader.remove();
            }, 600);
        }, 650);
    }

    // ===== LIVE CLOCK (WIB) =====
    function startLiveClock() {
        function update() {
            if (!dom.liveClock) return;
            const now = new Date();
            // Format waktu WIB (UTC+7)
            const options = {
                timeZone: 'Asia/Jakarta',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            };
            const timeStr = new Intl.DateTimeFormat('id-ID', options).format(now).replace(/\./g, ':');
            dom.liveClock.textContent = `${timeStr} WIB`;
        }
        update();
        setInterval(update, 1000);
    }

    // ===== DATA PERSISTENCE =====
    function loadData() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            data = raw ? JSON.parse(raw) : [];
        } catch {
            data = [];
        }
    }

    function saveData() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.error('Gagal menyimpan data ke localStorage', e);
        }
    }

    async function loadFromJSON() {
        try {
            const res = await fetch('data.json');
            if (res.ok) {
                data = await res.json();
                saveData();
            }
        } catch (e) {
            console.warn('Gagal memuat data.json, menggunakan template kosong', e);
            data = [];
        }
    }

    // ===== EVENT BINDINGS =====
    function bindEvents() {
        // Hamburger Drawer Toggle
        if (dom.hamburgerBtn) {
            dom.hamburgerBtn.addEventListener('click', toggleMobileDrawer);
        }

        // Global Search (Desktop & Mobile)
        if (dom.globalSearch) {
            dom.globalSearch.addEventListener('input', (e) => {
                if (dom.globalSearchMobile) dom.globalSearchMobile.value = e.target.value;
                currentPage = 1;
                applyFilters();
            });
        }
        if (dom.globalSearchMobile) {
            dom.globalSearchMobile.addEventListener('input', (e) => {
                if (dom.globalSearch) dom.globalSearch.value = e.target.value;
                currentPage = 1;
                applyFilters();
            });
        }

        // Header Buttons (Ekspor, Reset, Tambah)
        if (dom.btnExportTop) dom.btnExportTop.addEventListener('click', exportJSON);
        if (dom.btnExportMobile) dom.btnExportMobile.addEventListener('click', exportJSON);
        if (dom.btnExportTable) dom.btnExportTable.addEventListener('click', exportJSON);

        if (dom.btnResetData) dom.btnResetData.addEventListener('click', handleResetData);
        if (dom.btnResetMobile) dom.btnResetMobile.addEventListener('click', handleResetData);

        // Tombol Tambah Alat (Buka Accordion & Scroll)
        const handleTambahClick = () => {
            openAccordion();
            closeMobileDrawer();
            resetForm();
            setTimeout(() => {
                scrollToElement(dom.accordionForm, 25);
                if (dom.namaAlat) dom.namaAlat.focus({ preventScroll: true });
            }, 60);
        };
        if (dom.btnTambahAlatTop) dom.btnTambahAlatTop.addEventListener('click', handleTambahClick);
        if (dom.btnTambahAlatMobile) dom.btnTambahAlatMobile.addEventListener('click', handleTambahClick);

        // Accordion Toggle
        if (dom.accordionToggle) {
            dom.accordionToggle.addEventListener('click', toggleAccordion);
        }

        // Form Submit & Batal
        if (dom.form) {
            dom.form.addEventListener('submit', handleSubmit);
        }
        if (dom.btnBatal) {
            dom.btnBatal.addEventListener('click', resetForm);
        }

        // Filter Controls
        if (dom.filterKategori) dom.filterKategori.addEventListener('change', () => { currentPage = 1; applyFilters(); renderKategoriGrid(); });
        if (dom.filterKondisi) dom.filterKondisi.addEventListener('change', () => { currentPage = 1; applyFilters(); });

        // Table Sorting
        $$('.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const field = th.dataset.sort;
                if (sortField === field) {
                    sortAsc = !sortAsc;
                } else {
                    sortField = field;
                    sortAsc = true;
                }
                updateSortIcons();
                applySort();
            });
        });

        // Check All
        if (dom.checkAll) {
            dom.checkAll.addEventListener('change', (e) => {
                const checked = e.target.checked;
                const pageData = getPageData();
                pageData.forEach(item => {
                    if (checked) {
                        selectedIds.add(item.id);
                    } else {
                        selectedIds.delete(item.id);
                    }
                });
                renderTable();
                updateDeleteBtn();
            });
        }

        // Bulk Delete
        if (dom.btnDeleteSelected) {
            dom.btnDeleteSelected.addEventListener('click', () => {
                if (selectedIds.size === 0) return;
                showConfirm(
                    'Hapus Perangkat Terpilih',
                    `Yakin ingin menghapus <strong>${selectedIds.size}</strong> perangkat yang dipilih?`,
                    () => {
                        data = data.filter(d => !selectedIds.has(d.id));
                        selectedIds.clear();
                        saveData();
                        populateFilterKategori();
                        applyFilters();
                        updateDashboard();
                        updateDeleteBtn();
                        toast('Perangkat terpilih berhasil dihapus!', 'success');
                    }
                );
            });
        }

        // Confirm Modal Actions
        if (dom.confirmCancel) dom.confirmCancel.addEventListener('click', closeModal);
        if (dom.confirmOk) dom.confirmOk.addEventListener('click', () => {
            if (confirmCallback) confirmCallback();
            closeModal();
        });

        // Close Mobile Drawer saat resize ke desktop (> 768px)
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                closeMobileDrawer();
            }
        });

        // Close Mobile Drawer saat klik di luar
        document.addEventListener('click', (e) => {
            if (dom.mobileDrawer && dom.mobileDrawer.classList.contains('open')) {
                if (!dom.mobileDrawer.contains(e.target) && !dom.hamburgerBtn.contains(e.target)) {
                    closeMobileDrawer();
                }
            }
        });
    }

    // ===== SMOOTH SCROLL DENGAN OFFSET HEADER =====
    function scrollToElement(el, extraOffset = 25) {
        if (!el) return;
        const headerHeight = dom.appHeader ? dom.appHeader.offsetHeight : 68;
        const targetY = el.getBoundingClientRect().top + window.pageYOffset - (headerHeight + extraOffset);
        window.scrollTo({
            top: Math.max(0, targetY),
            behavior: 'smooth'
        });
    }

    // ===== MOBILE DRAWER =====
    function toggleMobileDrawer() {
        const isOpen = dom.mobileDrawer.classList.toggle('open');
        dom.hamburgerIcon.className = isOpen ? 'bi bi-x-lg' : 'bi bi-list';
    }

    function closeMobileDrawer() {
        if (dom.mobileDrawer) dom.mobileDrawer.classList.remove('open');
        if (dom.hamburgerIcon) dom.hamburgerIcon.className = 'bi bi-list';
    }

    // ===== ACCORDION =====
    function toggleAccordion() {
        dom.accordionForm.classList.toggle('open');
    }

    function openAccordion() {
        dom.accordionForm.classList.add('open');
    }

    // ===== FORM HANDLING =====
    function handleSubmit(e) {
        e.preventDefault();

        const id = dom.editId.value;
        const item = {
            id: id || generateId(),
            namaAlat: dom.namaAlat.value.trim(),
            kategori: dom.kategori.value,
            kondisi: dom.kondisi.value,
            merkBrand: dom.merkBrand.value.trim(),
            nomorRak: dom.nomorRak.value.trim(),
            tahunPengadaan: dom.tahunPengadaan.value ? parseInt(dom.tahunPengadaan.value, 10) : null,
            jumlah: parseInt(dom.jumlah.value, 10) || 1,
        };

        if (id) {
            const idx = data.findIndex(d => d.id === id);
            if (idx !== -1) {
                data[idx] = item;
                toast('Data perangkat berhasil diperbarui!', 'success');
            }
        } else {
            data.unshift(item); // Masukkan di paling atas
            toast('Perangkat baru berhasil ditambahkan!', 'success');
        }

        saveData();
        resetForm();
        populateFilterKategori();
        applyFilters();
        updateDashboard();
    }

    function resetForm() {
        dom.form.reset();
        dom.editId.value = '';
        dom.jumlah.value = '1';
        dom.btnSubmit.innerHTML = '<i class="bi bi-floppy-fill"></i> Simpan Data';
        dom.btnBatal.style.display = 'none';
        dom.accordionTitle.innerHTML = '<i class="bi bi-plus-circle-fill"></i> Tambah Perangkat Baru';
    }

    function editItem(id) {
        const item = data.find(d => d.id === id);
        if (!item) return;

        dom.editId.value = item.id;
        dom.namaAlat.value = item.namaAlat;
        dom.kategori.value = item.kategori;
        dom.kondisi.value = item.kondisi;
        dom.merkBrand.value = item.merkBrand || '';
        dom.nomorRak.value = item.nomorRak || '';
        dom.tahunPengadaan.value = item.tahunPengadaan || '';
        dom.jumlah.value = item.jumlah || 1;

        dom.btnSubmit.innerHTML = '<i class="bi bi-pencil-square"></i> Simpan Perubahan';
        dom.btnBatal.style.display = 'inline-flex';
        dom.accordionTitle.innerHTML = `<i class="bi bi-pencil-square"></i> Edit: <strong>${escapeHtml(item.namaAlat)}</strong>`;
        openAccordion();

        setTimeout(() => {
            scrollToElement(dom.accordionForm, 25);
            if (dom.namaAlat) dom.namaAlat.focus({ preventScroll: true });
        }, 60);
    }

    // ===== DELETE ITEMS =====
    function deleteItem(id) {
        const item = data.find(d => d.id === id);
        if (!item) return;

        showConfirm(
            'Hapus Perangkat',
            `Yakin ingin menghapus perangkat "<strong>${escapeHtml(item.namaAlat)}</strong>"?`,
            () => {
                data = data.filter(d => d.id !== id);
                selectedIds.delete(id);
                saveData();
                populateFilterKategori();
                applyFilters();
                updateDashboard();
                updateDeleteBtn();
                toast('Perangkat berhasil dihapus!', 'success');
            }
        );
    }

    function handleResetData() {
        showConfirm(
            'Reset Data ke Default',
            'Seluruh data perubahan akan dihapus dan dikembalikan ke data default (12 perangkat lab TKJ). Lanjutkan?',
            async () => {
                localStorage.removeItem(STORAGE_KEY);
                selectedIds.clear();
                await loadFromJSON();
                populateFilterKategori();
                applyFilters();
                updateDashboard();
                updateDeleteBtn();
                closeMobileDrawer();
                toast('Data inventaris berhasil direset ke awal!', 'info');
            }
        );
    }

    // ===== FILTER & SEARCH =====
    function applyFilters() {
        const search = (dom.globalSearch ? dom.globalSearch.value : '').toLowerCase().trim();
        const cat = dom.filterKategori ? dom.filterKategori.value : '';
        const kon = dom.filterKondisi ? dom.filterKondisi.value : '';

        filteredData = data.filter(item => {
            const matchSearch = !search ||
                (item.namaAlat && item.namaAlat.toLowerCase().includes(search)) ||
                (item.merkBrand && item.merkBrand.toLowerCase().includes(search)) ||
                (item.nomorRak && item.nomorRak.toLowerCase().includes(search)) ||
                (item.kategori && item.kategori.toLowerCase().includes(search)) ||
                (item.kondisi && item.kondisi.toLowerCase().includes(search));

            const matchCat = !cat || item.kategori === cat;
            const matchKon = !kon || item.kondisi === kon;

            return matchSearch && matchCat && matchKon;
        });

        applySort();
    }

    // ===== SORT =====
    function applySort() {
        if (sortField) {
            filteredData.sort((a, b) => {
                let va = a[sortField] ?? '';
                let vb = b[sortField] ?? '';
                if (typeof va === 'string') va = va.toLowerCase();
                if (typeof vb === 'string') vb = vb.toLowerCase();
                if (va < vb) return sortAsc ? -1 : 1;
                if (va > vb) return sortAsc ? 1 : -1;
                return 0;
            });
        }

        renderTable();
        renderPagination();
    }

    function updateSortIcons() {
        $$('.sortable').forEach(th => {
            const field = th.dataset.sort;
            const icon = th.querySelector('i');
            if (!icon) return;
            if (sortField === field) {
                icon.className = sortAsc ? 'fa-solid fa-sort-up text-tosca' : 'fa-solid fa-sort-down text-tosca';
            } else {
                icon.className = 'fa-solid fa-sort';
            }
        });
    }

    function populateFilterKategori() {
        if (!dom.filterKategori) return;
        const cats = [...new Set(data.map(d => d.kategori).filter(Boolean))].sort();
        const current = dom.filterKategori.value;
        dom.filterKategori.innerHTML = '<option value="">Semua Kategori</option>';
        cats.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            if (c === current) opt.selected = true;
            dom.filterKategori.appendChild(opt);
        });
    }

    // ===== PAGINATION =====
    function getPageData() {
        const start = (currentPage - 1) * PER_PAGE;
        return filteredData.slice(start, start + PER_PAGE);
    }

    function totalPages() {
        return Math.max(1, Math.ceil(filteredData.length / PER_PAGE));
    }

    function renderPagination() {
        if (!dom.pagination) return;
        const tp = totalPages();
        let html = '';

        html += `<button ${currentPage === 1 ? 'disabled' : ''} onclick="InvenApp.goPage(${currentPage - 1})" title="Halaman Sebelumnya"><i class="fa-solid fa-chevron-left"></i></button>`;

        for (let i = 1; i <= tp; i++) {
            if (tp > 7) {
                if (i === 1 || i === tp || (i >= currentPage - 1 && i <= currentPage + 1)) {
                    html += `<button class="${i === currentPage ? 'active' : ''}" onclick="InvenApp.goPage(${i})">${i}</button>`;
                } else if (i === currentPage - 2 || i === currentPage + 2) {
                    html += `<button disabled>…</button>`;
                }
            } else {
                html += `<button class="${i === currentPage ? 'active' : ''}" onclick="InvenApp.goPage(${i})">${i}</button>`;
            }
        }

        html += `<button ${currentPage === tp ? 'disabled' : ''} onclick="InvenApp.goPage(${currentPage + 1})" title="Halaman Selanjutnya"><i class="fa-solid fa-chevron-right"></i></button>`;

        dom.pagination.innerHTML = html;
    }

    // ===== RENDER TABLE =====
    function renderTable() {
        if (!dom.tableBody) return;
        const rows = getPageData();

        // Update Counter Text di Header Tabel
        if (dom.tableFilterCount) {
            dom.tableFilterCount.textContent = `Menampilkan ${filteredData.length} dari ${data.length} perangkat lab`;
        }

        if (filteredData.length === 0) {
            dom.emptyState.style.display = 'block';
            dom.tableBody.innerHTML = '';
            dom.pagination.innerHTML = '';
            return;
        }

        dom.emptyState.style.display = 'none';

        const startNum = (currentPage - 1) * PER_PAGE;
        let html = '';

        rows.forEach((item, idx) => {
            const checked = selectedIds.has(item.id) ? 'checked' : '';
            const selectedClass = selectedIds.has(item.id) ? 'selected' : '';

            // Visual Icon Spesifik Perangkat & Kategori
            const vis = getItemVisual(item);
            const catData = getCategoryMeta(item.kategori);

            // Badge Kondisi dengan Ikon Kontekstual yang Berbeda
            let badgeClass = 'badge-baik';
            let badgeIcon = 'bi bi-patch-check-fill';
            if (item.kondisi === 'Kurang Baik') {
                badgeClass = 'badge-kurang';
                badgeIcon = 'fa-solid fa-screwdriver-wrench';
            } else if (item.kondisi === 'Rusak') {
                badgeClass = 'badge-rusak';
                badgeIcon = 'bi bi-x-octagon-fill';
            }

            html += `
                <tr class="${selectedClass}">
                    <td class="col-check"><input type="checkbox" data-id="${item.id}" ${checked} onchange="InvenApp.toggleCheck('${item.id}')"></td>
                    <td class="col-no">${startNum + idx + 1}</td>
                    <td class="col-device">
                        <div class="item-name-cell">
                            <div class="item-icon-avatar ${vis.catClass}" title="${escapeHtml(vis.label)}">
                                <i class="${vis.icon}"></i>
                            </div>
                            <div class="item-name-info">
                                <span class="item-title">${escapeHtml(item.namaAlat)}</span>
                                <span class="item-sub-code">${escapeHtml(item.id)} &bull; ${escapeHtml(item.merkBrand || '-')}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span class="cat-pill ${catData.badgeClass}">
                            <i class="${catData.icon}"></i> ${escapeHtml(item.kategori)}
                        </span>
                    </td>
                    <td><span class="cell-brand">${escapeHtml(item.merkBrand || '-')}</span></td>
                    <td><span class="badge ${badgeClass}"><i class="${badgeIcon}"></i> ${escapeHtml(item.kondisi)}</span></td>
                    <td><span class="cell-loc"><i class="bi bi-geo-alt"></i> ${escapeHtml(item.nomorRak || '-')}</span></td>
                    <td><span class="cell-year"><i class="bi bi-calendar3"></i> ${item.tahunPengadaan || '-'}</span></td>
                    <td><span class="qty-pill">${item.jumlah || 1} unit</span></td>
                    <td class="col-aksi">
                        <div class="action-btns">
                            <button class="btn-icon edit" title="Edit Data" onclick="InvenApp.edit('${item.id}')"><i class="bi bi-pencil-square"></i></button>
                            <button class="btn-icon delete" title="Hapus Data" onclick="InvenApp.del('${item.id}')"><i class="bi bi-trash3"></i></button>
                        </div>
                    </td>
                </tr>`;
        });

        dom.tableBody.innerHTML = html;

        const pageIds = rows.map(r => r.id);
        if (dom.checkAll) {
            dom.checkAll.checked = pageIds.length > 0 && pageIds.every(id => selectedIds.has(id));
        }
    }

    // ===== SELECTION =====
    function toggleCheck(id) {
        if (selectedIds.has(id)) {
            selectedIds.delete(id);
        } else {
            selectedIds.add(id);
        }
        renderTable();
        updateDeleteBtn();
    }

    function updateDeleteBtn() {
        if (!dom.btnDeleteSelected) return;
        if (selectedIds.size > 0) {
            dom.btnDeleteSelected.style.display = 'inline-flex';
            dom.selectedCount.textContent = selectedIds.size;
        } else {
            dom.btnDeleteSelected.style.display = 'none';
        }
    }

    // ===== DASHBOARD STATS =====
    function updateDashboard() {
        const total = data.length;
        const baik = data.filter(d => d.kondisi === 'Baik').length;
        const kurang = data.filter(d => d.kondisi === 'Kurang Baik').length;
        const rusak = data.filter(d => d.kondisi === 'Rusak').length;

        animateNumber(dom.totalPerangkat, total);
        animateNumber(dom.totalBaik, baik);
        animateNumber(dom.totalKurangBaik, kurang);
        animateNumber(dom.totalRusak, rusak);

        const pBaik = total ? Math.round((baik / total) * 100) : 0;
        const pKurang = total ? Math.round((kurang / total) * 100) : 0;
        const pRusak = total ? Math.round((rusak / total) * 100) : 0;

        if (dom.pctBaik) dom.pctBaik.textContent = `(${pBaik}%)`;
        if (dom.pctKurangBaik) dom.pctKurangBaik.textContent = `(${pKurang}%)`;
        if (dom.pctRusak) dom.pctRusak.textContent = `(${pRusak}%)`;

        if (dom.countBaik) dom.countBaik.textContent = `${baik} unit`;
        if (dom.countKurangBaik) dom.countKurangBaik.textContent = `${kurang} unit`;
        if (dom.countRusak) dom.countRusak.textContent = `${rusak} unit`;

        if (dom.barBaik) dom.barBaik.style.width = `${pBaik}%`;
        if (dom.barKurangBaik) dom.barKurangBaik.style.width = `${pKurang}%`;
        if (dom.barRusak) dom.barRusak.style.width = `${pRusak}%`;

        // Donut Chart
        updateChart(baik, kurang, rusak, total);

        // Kategori Grid
        renderKategoriGrid();
    }

    // ===== DONUT CHART (CHART.JS) =====
    function updateChart(baik, kurang, rusak, total) {
        if (dom.chartCenterTotal) {
            dom.chartCenterTotal.textContent = total;
        }

        if (typeof Chart === 'undefined') return;
        const canvas = $('#kondisiChart');
        if (!canvas) return;

        const chartData = [baik, kurang, rusak];
        const hasData = total > 0;

        if (donutChart) {
            donutChart.data.datasets[0].data = hasData ? chartData : [1];
            donutChart.data.datasets[0].backgroundColor = hasData
                ? ['#22c55e', '#f59e0b', '#ef4444']
                : ['#e2e8f0'];
            donutChart.update();
            return;
        }

        const ctx = canvas.getContext('2d');
        donutChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Baik', 'Kurang Baik', 'Rusak'],
                datasets: [{
                    data: hasData ? chartData : [1],
                    backgroundColor: hasData
                        ? ['#22c55e', '#f59e0b', '#ef4444']
                        : ['#e2e8f0'],
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '72%',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        enabled: hasData,
                        callbacks: {
                            label: function (ctx) {
                                const val = ctx.raw || 0;
                                const pct = total ? Math.round((val / total) * 100) : 0;
                                return ` ${ctx.label}: ${val} unit (${pct}%)`;
                            }
                        }
                    }
                },
                animation: {
                    animateScale: true,
                    animateRotate: true
                }
            }
        });
    }

    function animateNumber(el, target) {
        if (!el) return;
        const current = parseInt(el.textContent, 10) || 0;
        if (current === target) {
            el.textContent = target;
            return;
        }
        const diff = target - current;
        const steps = 15;
        const increment = diff / steps;
        let step = 0;

        const timer = setInterval(() => {
            step++;
            if (step >= steps) {
                el.textContent = target;
                clearInterval(timer);
            } else {
                el.textContent = Math.round(current + increment * step);
            }
        }, 30);
    }

    function renderKategoriGrid() {
        if (!dom.kategoriGrid) return;

        const counts = {};
        data.forEach(d => {
            if (d.kategori) counts[d.kategori] = (counts[d.kategori] || 0) + 1;
        });

        // 8 Kategori utama inventaris lab TKJ
        const defaultCats = [
            'Router', 'Switch', 'Access Point', 'Kabel & Konektor',
            'Komputer / PC', 'Monitor', 'Server', 'Tools'
        ];

        // Gabungkan semua kategori unik
        const allCats = Array.from(new Set([...defaultCats, ...Object.keys(counts)]));

        const sortedCats = allCats.map(cat => [cat, counts[cat] || 0])
                                  .sort((a, b) => b[1] - a[1]);

        const currentFilter = dom.filterKategori ? dom.filterKategori.value : '';

        let html = '';
        sortedCats.forEach(([cat, count]) => {
            const meta = getCategoryMeta(cat);
            const isActive = currentFilter === cat ? 'active-filter' : '';
            html += `
                <div class="kategori-card ${isActive}" onclick="InvenApp.filterByCat('${escapeHtml(cat)}')" title="Klik untuk memfilter: ${escapeHtml(cat)}">
                    <div class="kat-card-top">
                        <div class="kat-icon-wrap ${meta.class}"><i class="${meta.icon}"></i></div>
                        <span class="kat-count-badge">${count} unit</span>
                    </div>
                    <div class="kat-name" title="${escapeHtml(cat)}">${escapeHtml(cat)}</div>
                </div>`;
        });

        dom.kategoriGrid.innerHTML = html;
    }

    // ===== EXPORT JSON =====
    function exportJSON() {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'inventaris_lab_tkj_amar_husein.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast('Data inventaris berhasil diunduh (JSON)!', 'success');
        closeMobileDrawer();
    }

    // ===== TOAST NOTIFICATION =====
    function toast(msg, type = 'info') {
        if (!dom.toastContainer) return;
        const icons = {
            success: 'bi bi-check-circle-fill',
            error: 'bi bi-x-circle-fill',
            info: 'bi bi-info-circle-fill',
        };

        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.innerHTML = `<i class="${icons[type] || icons.info}"></i> <span>${msg}</span>`;
        dom.toastContainer.appendChild(el);

        setTimeout(() => {
            el.style.animation = 'toastSlideOut 0.3s ease forwards';
            setTimeout(() => el.remove(), 300);
        }, 3200);
    }

    // ===== CONFIRM MODAL =====
    function showConfirm(title, msg, callback) {
        if (!dom.confirmModal) return;
        dom.confirmTitle.textContent = title;
        dom.confirmMsg.innerHTML = msg;
        confirmCallback = callback;
        dom.confirmModal.classList.add('show');
    }

    function closeModal() {
        if (!dom.confirmModal) return;
        dom.confirmModal.classList.remove('show');
        confirmCallback = null;
    }

    // ===== UTILITY =====
    function generateId() {
        const nums = data.map(d => {
            const m = d.id && d.id.match(/^INV-(\d+)$/);
            return m ? parseInt(m[1], 10) : 0;
        });
        const max = nums.length ? Math.max(...nums) : 0;
        return `INV-${String(max + 1).padStart(3, '0')}`;
    }

    function escapeHtml(str) {
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(str || '').replace(/[&<>"']/g, c => map[c]);
    }

    // ===== GLOBAL WINDOW API (UNTUK ONCLICK INLINE DI TABEL) =====
    window.InvenApp = {
        goPage(p) {
            currentPage = Math.max(1, Math.min(p, totalPages()));
            renderTable();
            renderPagination();
        },
        edit(id) {
            editItem(id);
        },
        filterByCat(cat) {
            if (!dom.filterKategori) return;
            if (dom.filterKategori.value === cat) {
                dom.filterKategori.value = '';
                toast('Menampilkan seluruh kategori', 'info');
            } else {
                dom.filterKategori.value = cat;
                toast(`Memfilter kategori: ${cat}`, 'info');
            }
            currentPage = 1;
            applyFilters();
            renderKategoriGrid();
            setTimeout(() => {
                const tbl = document.getElementById('inventoryTableSection');
                scrollToElement(tbl, 25);
            }, 60);
        },
        del(id) {
            deleteItem(id);
        },
        toggleCheck(id) {
            toggleCheck(id);
        },
    };

    // ===== START APP ON DOM READY =====
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
