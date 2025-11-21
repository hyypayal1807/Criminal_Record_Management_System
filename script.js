/* CRMS - script.js
   Frontend-only prototype with localStorage persistence
*/

(() => {
  // ---------- Helpers ----------
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const show = el => el && el.classList.remove('hidden'), hide = el => el && el.classList.add('hidden');
  const toast = (msg, t = 2500) => {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), t);
  };

  // ---------- DOM ----------
  const homeView = $('#homeView');
  const loginView = $('#loginView');
  const appShell = $('#appShell');
  const sideNav = $('#sideNav');
  const roleBadge = $('#currentRoleBadge');
  const welcomeTxt = $('#welcomeTxt');
  const addCriminalBtn = $('#addCriminalBtn');
  const modalOverlay = $('#modalOverlay');
  const modalTitle = $('#modalTitle');
  const criminalForm = $('#criminalForm');
  const criminalTableBody = $('#criminalTable tbody');
  const policeTableBody = $('#policeTable tbody');
  const wantedGrid = $('#wantedGrid');
  const statTotal = $('#statTotal');
  const statWanted = $('#statWanted');
  const statAssigned = $('#statAssigned');
  const globalSearch = $('#globalSearch');
  const tableFilter = $('#tableFilter');
  const policeSearch = $('#policeSearch');
  const complaintForm = $('#complaintForm');

  // Login related elements
  const loginForm = $('#loginForm');
  const usernameInput = $('#username');
  const passwordInput = $('#password');

  // Modal / confirm elements
  const closeModal = $('#closeModal');
  const modalCancel = $('#modalCancel');
  const modalOverlayEl = $('#modalOverlay');
  const confirmOverlay = $('#confirmOverlay');
  const confirmYes = $('#confirmYes');
  const confirmNo = $('#confirmNo');

  // Sidebar / logout
  const logoutBtn = $('#logoutBtn');

  // View sections
  const adminDashboard = $('#adminDashboard');
  const policeDashboard = $('#policeDashboard');
  const publicView = $('#publicView');

  // Buttons
  $('#goLoginBtn').addEventListener('click', showLogin);
  $('#startBtn').addEventListener('click', showLogin);
  $('#backHome').addEventListener('click', () => navigateTo('home'));
  $('#demoLoginBtn').addEventListener('click', () => {
    usernameInput.value = 'admin';
    passwordInput.value = 'admin123';
    loginForm.requestSubmit();
  });

  $('#goLoginBtn').addEventListener('click', showLogin);

  // ---------- Storage / Data ----------
  const STORAGE_KEY = 'crms_data_v1';
  const USERS_KEY = 'crms_users_v1';

  function seedData() {
    if (!localStorage.getItem(STORAGE_KEY)) {
      const sample = [
        { id: genId(), name: 'Atul Singh', age: 21, crime: 'Rape', location: 'Ghaziabad', status: 'Wanted', officer: 'Payal Cha..', notes: '' },
        { id: genId(), name: 'Ravi Sharma', age: 21, crime: 'Chori', location: 'Ghaziabad', status: 'Wanted', officer: 'Payal Cha..', notes: 'Vinod putra ravi chor hain ' },
        { id: genId(), name: 'Ravi Kumar', age: 36, crime: 'Robbery', location: 'Ghaziabad', status: 'Wanted', officer: 'Inspector Sharma', notes: '' },
        { id: genId(), name: 'Aman Singh', age: 41, crime: 'Fraud', location: 'Noida', status: 'Under Investigation', officer: 'Officer Verma', notes: '' },
        { id: genId(), name: 'Mukesh Yadav', age: 28, crime: 'Assault', location: 'Ghaziabad', status: 'Arrested', officer: 'Inspector Sharma', notes: '' },
        { id: genId(), name: 'Suresh Patel', age: 32, crime: 'Cyber Crime', location: 'Delhi', status: 'Wanted', officer: '', notes: '' }
      ];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
    }
    // seed a simple users store (frontend-only)
    if (!localStorage.getItem(USERS_KEY)) {
      const users = [
        { username: 'admin', password: 'admin123', role: 'Admin', display: 'Administrator' },
        { username: 'officer', password: 'officer123', role: 'Police', display: 'Police Officer' },
        { username: 'user', password: 'user123', role: 'Public', display: 'Public User' }
      ];
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  }
  function readRecords() { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  function writeRecords(arr) { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); }
  function genId() { return 'CR' + Math.random().toString(36).slice(2,9).toUpperCase(); }

  // ---------- App State ----------
  let currentUser = null;
  let toDeleteId = null;

  // ---------- Navigation ----------
  function showLogin() {
    hide(homeView);
    show(loginView);
    hide(appShell);
  }
  function navigateTo(place) {
    // places: 'home' | 'login' | 'admin' | 'police' | 'public'
    if (place === 'home') {
      show(homeView); hide(loginView); hide(appShell);
    } else if (place === 'login') {
      hide(homeView); show(loginView); hide(appShell);
    } else {
      // show appShell and set role-specific view
      hide(homeView); hide(loginView); show(appShell);
      // build side nav for currentUser
      buildSideNav();
      renderForRole();
    }
  }

  function buildSideNav() {
    sideNav.innerHTML = '';
    const role = currentUser ? currentUser.role : 'Public';
    roleBadge.textContent = role;
    welcomeTxt.textContent = `${currentUser.display} (${role})`;

    const addLink = (text, id, cb) => {
      const btn = document.createElement('button');
      btn.textContent = text;
      btn.dataset.view = id;
      btn.addEventListener('click', () => {
        [...sideNav.children].forEach(n => n.classList.remove('active'));
        btn.classList.add('active');
        showRoleView(id);
      });
      sideNav.appendChild(btn);
      return btn;
    };

    if (role === 'Admin') {
      addLink('Dashboard', 'admin');
      addLink('Police', 'police');
      addLink('Public View', 'public');
      // default active
      sideNav.children[0].classList.add('active');
      showRoleView('admin');
    } else if (role === 'Police') {
      addLink('Police Dashboard', 'police');
      addLink('Public View', 'public');
      sideNav.children[0].classList.add('active');
      showRoleView('police');
    } else {
      addLink('Public View', 'public');
      sideNav.children[0].classList.add('active');
      showRoleView('public');
    }
  }

  function showRoleView(id) {
    // show/hide role views accordingly
    const map = { admin: adminDashboard, police: policeDashboard, public: publicView };
    Object.values(map).forEach(v => v.classList.add('hidden'));
    const el = map[id];
    if (el) el.classList.remove('hidden');

    // show/hide Add button
    if (currentUser && currentUser.role === 'Admin' && id === 'admin') {
      addCriminalBtn.classList.remove('hide-on-public');
    } else {
      addCriminalBtn.classList.add('hide-on-public');
    }
  }

  // ---------- Auth ----------
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const u = usernameInput.value.trim();
    const p = passwordInput.value.trim();
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const found = users.find(x => x.username === u && x.password === p);
    if (!found) {
      alert('Incorrect username/password');
      return;
    }
    currentUser = { ...found };
    navigateTo(found.role === 'Admin' ? 'admin' : (found.role === 'Police' ? 'police' : 'public'));
    usernameInput.value = passwordInput.value = '';
    toast('Logged in as ' + found.display);
  });

  logoutBtn.addEventListener('click', () => {
    currentUser = null;
    navigateTo('home');
  });

  // ---------- Rendering / UI ----------
  function renderAll() {
    const data = readRecords();
    // Table for admin
    criminalTableBody.innerHTML = '';
    data.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.id}</td>
        <td>${item.name}</td>
        <td>${item.age}</td>
        <td>${item.crime}</td>
        <td>${item.location}</td>
        <td>${item.status}</td>
        <td>${item.officer || '-'}</td>
        <td>
          <button class="btn" data-action="view" data-id="${item.id}" title="View"><i class="fa-solid fa-eye"></i></button>
          <button class="btn" data-action="edit" data-id="${item.id}" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn" data-action="delete" data-id="${item.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </td>`;
      criminalTableBody.appendChild(tr);
    });

    // Police table
    policeTableBody.innerHTML = '';
    data.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.id}</td>
        <td>${item.name}</td>
        <td>${item.crime}</td>
        <td>${item.status}</td>
        <td>${item.officer || '-'}</td>
        <td>
          <button class="btn" data-role-action="view" data-id="${item.id}"><i class="fa-solid fa-eye"></i></button>
        </td>`;
      policeTableBody.appendChild(tr);
    });

    // Wanted grid
    wantedGrid.innerHTML = '';
    data.filter(d => d.status === 'Wanted').forEach(item => {
      const card = document.createElement('div');
      card.className = 'card wanted';
      card.innerHTML = `
        <div class="name">${item.name}</div>
        <div class="meta">${item.crime} • ${item.location}</div>
        <div class="tags">Age: ${item.age} • ID: ${item.id}</div>
        <div class="actions" style="margin-top:8px">
          <button class="btn" data-public-view="${item.id}">View</button>
        </div>`;
      wantedGrid.appendChild(card);
    });

    // stats
    statTotal.textContent = data.length;
    statWanted.textContent = data.filter(d => d.status === 'Wanted').length;
    statAssigned.textContent = data.filter(d => d.officer && d.officer.trim() !== '').length;
  }

  // ---------- Actions: Table buttons (delegation) ----------
  criminalTableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'view') openViewModal(id);
    if (action === 'edit') openEditModal(id);
    if (action === 'delete') openConfirmDelete(id);
  });

  policeTableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;
    openViewModal(id);
  });

  wantedGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.publicView;
    openViewModal(id);
  });

  // ---------- Modal Operations ----------
  function openViewModal(id) {
    const rec = readRecords().find(r => r.id === id);
    if (!rec) { toast('Record not found'); return; }
    modalTitle.textContent = 'Criminal Details';
    // fill form fields readonly
    $('#criminalId').value = rec.id;
    $('#criminalName').value = rec.name;
    $('#criminalAge').value = rec.age;
    $('#criminalCrime').value = rec.crime;
    $('#criminalLocation').value = rec.location;
    $('#criminalStatus').value = rec.status;
    $('#criminalOfficer').value = rec.officer;
    $('#criminalNotes').value = rec.notes;
    // show modal but disable editing
    modalOverlayEl.classList.remove('hidden');
    criminalForm.dataset.mode = 'view';
    [...criminalForm.elements].forEach(el => {
      if (el.tagName.toLowerCase() === 'button') return;
      el.disabled = true;
    });
    $('#modalCancel').textContent = 'Close';
  }

  function openEditModal(id) {
    const rec = readRecords().find(r => r.id === id);
    if (!rec) { toast('Record not found'); return; }
    modalTitle.textContent = 'Edit Criminal';
    $('#criminalId').value = rec.id;
    $('#criminalName').value = rec.name;
    $('#criminalAge').value = rec.age;
    $('#criminalCrime').value = rec.crime;
    $('#criminalLocation').value = rec.location;
    $('#criminalStatus').value = rec.status;
    $('#criminalOfficer').value = rec.officer;
    $('#criminalNotes').value = rec.notes;
    modalOverlayEl.classList.remove('hidden');
    criminalForm.dataset.mode = 'edit';
    // enable inputs
    [...criminalForm.elements].forEach(el => el.disabled = false);
    $('#modalCancel').textContent = 'Cancel';
  }

  function openAddModal() {
    modalTitle.textContent = 'Add Criminal';
    $('#criminalId').value = '';
    $('#criminalName').value = '';
    $('#criminalAge').value = '';
    $('#criminalCrime').value = '';
    $('#criminalLocation').value = '';
    $('#criminalStatus').value = 'Wanted';
    $('#criminalOfficer').value = '';
    $('#criminalNotes').value = '';
    modalOverlayEl.classList.remove('hidden');
    criminalForm.dataset.mode = 'add';
    [...criminalForm.elements].forEach(el => el.disabled = false);
    $('#modalCancel').textContent = 'Cancel';
  }

  closeModal.addEventListener('click', () => modalOverlayEl.classList.add('hidden'));
  modalCancel.addEventListener('click', () => modalOverlayEl.classList.add('hidden'));

  // ---------- Delete confirmation ----------
  function openConfirmDelete(id) {
    toDeleteId = id;
    confirmOverlay.classList.remove('hidden');
  }
  confirmNo.addEventListener('click', () => { confirmOverlay.classList.add('hidden'); toDeleteId = null; });
  confirmYes.addEventListener('click', () => {
    const arr = readRecords().filter(x => x.id !== toDeleteId);
    writeRecords(arr);
    confirmOverlay.classList.add('hidden');
    toDeleteId = null;
    renderAll();
    toast('Record deleted');
  });

  // ---------- Form save ----------
  criminalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = criminalForm.dataset.mode;
    const id = $('#criminalId').value;
    const name = $('#criminalName').value.trim();
    const age = Number($('#criminalAge').value);
    const crime = $('#criminalCrime').value.trim();
    const location = $('#criminalLocation').value.trim();
    const status = $('#criminalStatus').value;
    const officer = $('#criminalOfficer').value.trim();
    const notes = $('#criminalNotes').value.trim();

    if (!name || !crime || !location || !status || !age) {
      alert('Please fill required fields');
      return;
    }

    const records = readRecords();
    if (mode === 'add') {
      const newRec = { id: genId(), name, age, crime, location, status, officer, notes };
      records.unshift(newRec);
      writeRecords(records);
      toast('Record added');
    } else if (mode === 'edit') {
      const idx = records.findIndex(r => r.id === id);
      if (idx >= 0) {
        records[idx] = { id, name, age, crime, location, status, officer, notes };
        writeRecords(records);
        toast('Record updated');
      } else {
        alert('Record not found');
      }
    }
    modalOverlayEl.classList.add('hidden');
    renderAll();
  });

  // ---------- Add button ----------
  addCriminalBtn.addEventListener('click', openAddModal);

  // ---------- Global search & filtering ----------
  globalSearch.addEventListener('input', () => {
    const q = globalSearch.value.trim().toLowerCase();
    if (!q) { renderAll(); return; }
    const records = readRecords().filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.crime.toLowerCase().includes(q) ||
      r.location.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
    );
    // repopulate admin table quickly
    criminalTableBody.innerHTML = '';
    records.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.id}</td>
        <td>${item.name}</td>
        <td>${item.age}</td>
        <td>${item.crime}</td>
        <td>${item.location}</td>
        <td>${item.status}</td>
        <td>${item.officer || '-'}</td>
        <td>
          <button class="btn" data-action="view" data-id="${item.id}" title="View"><i class="fa-solid fa-eye"></i></button>
          <button class="btn" data-action="edit" data-id="${item.id}" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn" data-action="delete" data-id="${item.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </td>`;
      criminalTableBody.appendChild(tr);
    });
  });

  tableFilter.addEventListener('input', () => {
    const q = tableFilter.value.trim().toLowerCase();
    const rows = [...criminalTableBody.querySelectorAll('tr')];
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(q) ? '' : 'none';
    });
  });

  policeSearch.addEventListener('input', () => {
    const q = policeSearch.value.trim().toLowerCase();
    const rows = [...policeTableBody.querySelectorAll('tr')];
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = txt.includes(q) ? '' : 'none';
    });
  });

  // ---------- Complaint form ----------
  complaintForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#complaintName').value.trim();
    const email = $('#complaintEmail').value.trim();
    const text = $('#complaintText').value.trim();
    if (!name || !email || !text) {
      alert('Please fill all fields');
      return;
    }
    // In a real app we'd send to server. Here we just show success.
    complaintForm.reset();
    toast('Complaint submitted. Thank you.');
  });

  // ---------- small utilities ----------
  $('#clearSearch').addEventListener('click', () => { globalSearch.value = ''; renderAll(); });

  // route-based rendering
  function renderForRole() {
    if (!currentUser) return;
    if (currentUser.role === 'Admin') {
      adminDashboard.classList.remove('hidden');
      policeDashboard.classList.add('hidden');
      publicView.classList.add('hidden');
    } else if (currentUser.role === 'Police') {
      adminDashboard.classList.add('hidden');
      policeDashboard.classList.remove('hidden');
      publicView.classList.add('hidden');
    } else {
      adminDashboard.classList.add('hidden');
      policeDashboard.classList.add('hidden');
      publicView.classList.remove('hidden');
    }
    renderAll();
  }

  // initial setup
  function init() {
    seedData();
    navigateTo('home');

    // quick demo: if user is already stored in session (optionally)
    // Not implementing session persistence for simplicity
    renderAll();
  }

  // Start
  init();

  // Expose for debugging (optional)
  window.CRMS = {
    readRecords, writeRecords, genId, renderAll
  };

})();
