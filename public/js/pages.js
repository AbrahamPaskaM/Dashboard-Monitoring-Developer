/* ========================================
   pages.js — Logic untuk halaman CRUD
   (sprints, tasks, bugs, standups, team)
   ======================================== */

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;

  const user = getUser();
  const isProductOwner = user && user.role_name === 'product_owner';

  // Detect current page
  const page = window.location.pathname.split('/').pop().replace('.html', '');

  // Product Owner: hanya boleh akses dashboard, standups & team
  const restrictedPages = ['sprints', 'tasks', 'bugs'];
  if (isProductOwner && restrictedPages.includes(page)) {
    showToast('Anda tidak memiliki akses ke halaman ini', 'error');
    window.location.href = '/dashboard.html';
    return;
  }

  setupSidebar();

  // Load data per page
  switch (page) {
    case 'sprints': loadSprints(); break;
    case 'tasks': loadTasks(); break;
    case 'bugs': loadBugs(); break;
    case 'standups': loadStandups(); break;
    case 'team': loadTeam(); break;
  }

  // Modal close
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.remove('active');
    }
    if (e.target.id === 'modal-cancel') {
      document.getElementById('modal-overlay').classList.remove('active');
    }
  });
});

// ---------- Sidebar Setup (shared) ----------
function setupSidebar() {
  const user = getUser();
  const isProductOwner = user && user.role_name === 'product_owner';

  if (user) {
    document.getElementById('user-avatar').textContent = (user.name || 'U').charAt(0).toUpperCase();
    document.getElementById('user-name').textContent = user.name || 'User';
    document.getElementById('user-role').textContent = (user.role_name || 'user').replace('_', ' ');
  }

  const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
  document.querySelectorAll('.sidebar__link[data-page]').forEach(link => {
    if (link.dataset.page === currentPage) {
      link.classList.add('sidebar__link--active');
    }

    // Sembunyikan menu yang tidak boleh diakses Product Owner
    if (isProductOwner) {
      const restrictedPages = ['sprints', 'tasks', 'bugs'];
      if (restrictedPages.includes(link.dataset.page)) {
        link.style.display = 'none';
      }
    }
  });

  document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    clearAuth();
    window.location.href = '/login.html';
  });
}

// ---------- Helpers ----------
function renderTable(tbodyId, rows, emptyMsg) {
  const tbody = document.getElementById(tbodyId);
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="20" style="text-align:center;color:var(--text-muted);padding:40px;font-style:italic">${emptyMsg}</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.join('');
}

function fmtDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtDateInput(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toISOString().split('T')[0];
}

function fmtDateTime(dateStr) {
  if (!dateStr) return '<span style="color:var(--text-muted)">—</span>';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' ' +
         d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function calcCycleTime(startedAt, completedAt) {
  if (!startedAt || !completedAt) return '<span style="color:var(--text-muted)">—</span>';
  const diffMs = new Date(completedAt) - new Date(startedAt);
  const totalMinutes = Math.round(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const totalHours = totalMinutes / 60;
  const color = totalHours <= 8 ? 'var(--success)' : totalHours <= 24 ? 'var(--warning)' : 'var(--danger)';
  const label = hours > 0 ? `${hours}j ${minutes}m` : `${minutes}m`;
  return `<span style="font-weight:600;color:${color}">${label}</span>`;
}

function openModal() {
  document.getElementById('modal-overlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

async function deleteItem(type, id) {
  if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
  try {
    await apiFetch(`/${type}/${id}`, { method: 'DELETE' });
    showToast('Data berhasil dihapus!', 'success');
    if (type === 'sprints') loadSprints();
    else if (type === 'tasks') loadTasks();
    else if (type === 'bugs') loadBugs();
    else if (type === 'standups') loadStandups();
    else if (type === 'users') loadTeam();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===================== SPRINTS =====================
async function loadSprints() {
  try {
    const data = await apiFetch('/sprints');
    const user = getUser();
    const isTechLead = user && user.role_name === 'tech_lead';
    const rows = data.map(s => {
      const actual = s.computed_actual || 0;
      const planned = s.velocity_planned || 0;
      const pct = planned > 0 ? Math.round((actual / planned) * 100) : 0;
      const pctColor = pct >= 80 ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--danger)';
      const done = s.completed_tasks || 0;
      const total = s.total_tasks || 0;
      return `
      <tr>
        <td style="font-weight:600;color:var(--text-primary)">${s.name}</td>
        <td><span class="badge badge-${s.status}">${s.status}</span></td>
        <td>${fmtDate(s.start_date)}</td>
        <td>${fmtDate(s.end_date)}</td>
        <td>${planned}</td>
        <td>
          <span style="font-weight:600;color:${pctColor}">${actual}</span>
          <span style="color:var(--text-muted);font-size:0.75rem"> / ${planned} SP (${pct}%)</span>
        </td>
        <td>
          <span style="font-weight:600">${done}</span>
          <span style="color:var(--text-muted);font-size:0.75rem"> / ${total} tasks</span>
        </td>
        ${isTechLead ? `<td>
          <button onclick="deleteItem('sprints', ${s.id})" style="padding:4px 8px;border:none;border-radius:var(--radius-sm);background:var(--danger);color:#fff;cursor:pointer;font-size:0.75rem;">Hapus</button>
        </td>` : ''}
      </tr>
    `});
    const thead = document.querySelector('.data-table thead tr');
    if (isTechLead && thead && !thead.querySelector('.th-actions')) {
      thead.innerHTML += '<th class="th-actions">Actions</th>';
    }
    renderTable('data-tbody', rows, 'Belum ada data sprint');
  } catch (err) { showToast('Gagal memuat sprints: ' + err.message, 'error'); }
}

async function submitSprint(e) {
  e.preventDefault();
  const form = e.target;
  try {
    await apiFetch('/sprints', {
      method: 'POST',
      body: {
        name: form.name.value,
        goal: form.goal.value,
        start_date: form.start_date.value,
        end_date: form.end_date.value,
        status: form.status.value,
        velocity_planned: parseInt(form.velocity_planned.value) || 0,
      }
    });
    showToast('Sprint berhasil ditambahkan!', 'success');
    closeModal();
    form.reset();
    loadSprints();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===================== TASKS =====================
async function loadTasks() {
  try {
    // Load sprints & users for dropdown
    await loadSprintOptions();
    await loadUserOptions();
    const data = await apiFetch('/tasks');
    const user = getUser();
    const canEdit = user && (user.role_name === 'tech_lead' || user.role_name === 'developer');
    const rows = data.map(t => `
      <tr>
        <td style="font-weight:600;color:var(--text-primary)">${t.title}</td>
        <td><span class="badge badge-${t.status}">${t.status.replace('_', ' ')}</span></td>
        <td><span class="badge badge-${t.priority}">${t.priority}</span></td>
        <td>${t.story_points || 0}</td>
        <td>${t.assigned_to_name || '-'}</td>
        <td>${t.sprint_name || '-'}</td>
        <td>${fmtDateTime(t.started_at)}</td>
        <td>${fmtDateTime(t.completed_at)}</td>
        <td>${calcCycleTime(t.started_at, t.completed_at)}</td>
        ${canEdit ? `<td>
          <div style="display:flex;gap:8px">
            <select class="form-input" style="padding:4px 8px;font-size:0.78rem;min-width:110px" onchange="editTaskStatus(${t.id}, this.value)">
              <option value="backlog" ${t.status==='backlog'?'selected':''}>Backlog</option>
              <option value="todo" ${t.status==='todo'?'selected':''}>To Do</option>
              <option value="in_progress" ${t.status==='in_progress'?'selected':''}>In Progress</option>
              <option value="in_review" ${t.status==='in_review'?'selected':''}>In Review</option>
              <option value="done" ${t.status==='done'?'selected':''}>Done</option>
            </select>
            ${user.role_name === 'tech_lead' ? `<button onclick="deleteItem('tasks', ${t.id})" style="padding:4px 8px;border:none;border-radius:var(--radius-sm);background:var(--danger);color:#fff;cursor:pointer;font-size:0.75rem;">Hapus</button>` : ''}
          </div>
        </td>` : ''}
      </tr>
    `);
    // Update header jika ada kolom Actions
    const thead = document.querySelector('.data-table thead tr');
    if (canEdit && thead && !thead.querySelector('.th-actions')) {
      thead.innerHTML += '<th class="th-actions">Actions</th>';
    }
    renderTable('data-tbody', rows, 'Belum ada data task');
  } catch (err) { showToast('Gagal memuat tasks: ' + err.message, 'error'); }
}

async function editTaskStatus(taskId, newStatus) {
  try {
    await apiFetch(`/tasks/${taskId}`, {
      method: 'PUT',
      body: { status: newStatus }
    });
    showToast('Status task berhasil diubah!', 'success');
    loadTasks();
  } catch (err) { showToast(err.message, 'error'); }
}

async function submitTask(e) {
  e.preventDefault();
  const form = e.target;
  try {
    await apiFetch('/tasks', {
      method: 'POST',
      body: {
        title: form.title.value,
        description: form.description.value,
        sprint_id: form.sprint_id.value || null,
        assigned_to: form.assigned_to.value || null,
        status: form.status.value,
        priority: form.priority.value,
        story_points: parseInt(form.story_points.value) || 0,
      }
    });
    showToast('Task berhasil ditambahkan!', 'success');
    closeModal();
    form.reset();
    loadTasks();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===================== BUGS =====================
async function loadBugs() {
  try {
    await loadSprintOptions();
    await loadUserOptions();
    const data = await apiFetch('/bugs');
    const user = getUser();
    const canEdit = user && (user.role_name === 'tech_lead' || user.role_name === 'developer');
    const rows = data.map(b => `
      <tr>
        <td style="font-weight:600;color:var(--text-primary)">${b.title}</td>
        <td><span class="badge badge-${b.status}">${b.status.replace('_', ' ')}</span></td>
        <td><span class="badge badge-${b.severity}">${b.severity}</span></td>
        <td>${b.reopen_count > 0
          ? '<span class="badge badge-reopened">' + b.reopen_count + 'x</span>'
          : '<span style="color:var(--text-muted)">0</span>'
        }</td>
        <td>${b.assigned_to_name || '-'}</td>
        <td>${b.sprint_name || '-'}</td>
        <td>
          <button class="btn-history" onclick="showBugHistory(${b.id}, '${b.title.replace(/'/g, "\\'")}')"
            style="padding:4px 12px;border:1px solid var(--border-default);border-radius:var(--radius-sm);background:#f8f8fc;cursor:pointer;font-size:0.75rem;font-weight:600;color:var(--info);transition:all 0.15s"
            onmouseover="this.style.background='rgba(59,130,246,0.1)'"
            onmouseout="this.style.background='#f8f8fc'">
            📋 View
          </button>
        </td>
        ${canEdit ? `<td>
          <div style="display:flex;gap:8px">
            <select class="form-input" style="padding:4px 8px;font-size:0.78rem;min-width:110px" onchange="editBugStatus(${b.id}, this.value)">
              <option value="open" ${b.status==='open'?'selected':''}>Open</option>
              <option value="in_progress" ${b.status==='in_progress'?'selected':''}>In Progress</option>
              <option value="resolved" ${b.status==='resolved'?'selected':''}>Resolved</option>
              <option value="closed" ${b.status==='closed'?'selected':''}>Closed</option>
              <option value="reopened" ${b.status==='reopened'?'selected':''}>Reopened</option>
            </select>
            ${user.role_name === 'tech_lead' ? `<button onclick="deleteItem('bugs', ${b.id})" style="padding:4px 8px;border:none;border-radius:var(--radius-sm);background:var(--danger);color:#fff;cursor:pointer;font-size:0.75rem;">Hapus</button>` : ''}
          </div>
        </td>` : ''}
      </tr>
    `);
    // Update header jika ada kolom Actions
    const thead = document.querySelector('.data-table thead tr');
    if (canEdit && thead && !thead.querySelector('.th-actions')) {
      thead.innerHTML += '<th class="th-actions">Actions</th>';
    }
    renderTable('data-tbody', rows, 'Belum ada data bug');
  } catch (err) { showToast('Gagal memuat bugs: ' + err.message, 'error'); }
}

// ---------- Bug History Viewer ----------
async function showBugHistory(bugId, bugTitle) {
  const overlay = document.getElementById('history-modal-overlay');
  const body = document.getElementById('history-modal-body');
  const title = document.getElementById('history-modal-title');
  if (!overlay || !body) return;

  title.textContent = 'History: ' + bugTitle;
  body.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:24px">Loading...</p>';
  overlay.classList.add('active');

  try {
    const history = await apiFetch(`/bugs/${bugId}/history`);
    if (!history.length) {
      body.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:24px;font-style:italic">Belum ada riwayat perubahan status</p>';
      return;
    }

    body.innerHTML = `
      <div class="history-timeline">
        ${history.map((h, i) => `
          <div class="history-item" style="display:flex;gap:12px;padding:12px 0;${i < history.length - 1 ? 'border-bottom:1px solid var(--border-subtle)' : ''}">
            <div style="min-width:8px;display:flex;flex-direction:column;align-items:center">
              <div style="width:10px;height:10px;border-radius:50%;background:${
                h.new_status === 'reopened' ? 'var(--danger)' :
                h.new_status === 'closed' || h.new_status === 'resolved' ? 'var(--success)' :
                h.new_status === 'in_progress' ? 'var(--warning)' : 'var(--info)'
              };margin-top:4px"></div>
              ${i < history.length - 1 ? '<div style="flex:1;width:2px;background:var(--border-subtle);margin-top:4px"></div>' : ''}
            </div>
            <div style="flex:1">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                ${h.previous_status
                  ? '<span class="badge badge-' + h.previous_status + '">' + h.previous_status.replace('_', ' ') + '</span><span style="color:var(--text-muted)">→</span>'
                  : ''}
                <span class="badge badge-${h.new_status}">${h.new_status.replace('_', ' ')}</span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-top:4px">
                ${h.changed_by_name || 'System'} · ${fmtDate(h.created_at)}
                ${h.notes ? ' · <em>' + h.notes + '</em>' : ''}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (err) {
    body.innerHTML = `<p style="text-align:center;color:var(--danger);padding:24px">Gagal memuat history: ${err.message}</p>`;
  }
}

// Setup history modal close
document.addEventListener('DOMContentLoaded', () => {
  const historyOverlay = document.getElementById('history-modal-overlay');
  const historyClose = document.getElementById('history-modal-close');
  if (historyOverlay) {
    historyOverlay.addEventListener('click', (e) => {
      if (e.target === historyOverlay) historyOverlay.classList.remove('active');
    });
  }
  if (historyClose) {
    historyClose.addEventListener('click', () => {
      document.getElementById('history-modal-overlay').classList.remove('active');
    });
  }
});

async function editBugStatus(bugId, newStatus) {
  try {
    await apiFetch(`/bugs/${bugId}`, {
      method: 'PUT',
      body: { status: newStatus }
    });
    showToast('Status bug berhasil diubah!', 'success');
    loadBugs();
  } catch (err) { showToast(err.message, 'error'); }
}

async function submitBug(e) {
  e.preventDefault();
  const form = e.target;
  try {
    await apiFetch('/bugs', {
      method: 'POST',
      body: {
        title: form.title.value,
        description: form.description.value,
        sprint_id: form.sprint_id.value || null,
        assigned_to: form.assigned_to.value || null,
        severity: form.severity.value,
      }
    });
    showToast('Bug berhasil ditambahkan!', 'success');
    closeModal();
    form.reset();
    loadBugs();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===================== STANDUPS =====================
async function loadStandups() {
  try {
    await loadSprintOptions();
    const data = await apiFetch('/standups');
    const user = getUser();
    const rows = data.map(s => `
      <tr>
        <td style="font-weight:600;color:var(--text-primary)">${s.user_name || '-'}</td>
        <td>${fmtDate(s.standup_date)}</td>
        <td>${s.yesterday || '-'}</td>
        <td>${s.today || '-'}</td>
        <td>${s.blockers || '-'}</td>
        <td>
          ${user.role_name === 'tech_lead' || user.id === s.user_id ? `<button onclick="deleteItem('standups', ${s.id})" style="padding:4px 8px;border:none;border-radius:var(--radius-sm);background:var(--danger);color:#fff;cursor:pointer;font-size:0.75rem;">Hapus</button>` : ''}
        </td>
      </tr>
    `);
    const thead = document.querySelector('.data-table thead tr');
    if (thead && !thead.querySelector('.th-actions')) {
      thead.innerHTML += '<th class="th-actions">Actions</th>';
    }
    renderTable('data-tbody', rows, 'Belum ada data standup');
  } catch (err) { showToast('Gagal memuat standups: ' + err.message, 'error'); }
}

async function submitStandup(e) {
  e.preventDefault();
  const form = e.target;
  try {
    await apiFetch('/standups', {
      method: 'POST',
      body: {
        sprint_id: form.sprint_id.value || null,
        standup_date: form.standup_date.value,
        yesterday: form.yesterday.value,
        today: form.today.value,
        blockers: form.blockers.value,
      }
    });
    showToast('Standup berhasil ditambahkan!', 'success');
    closeModal();
    form.reset();
    loadStandups();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===================== TEAM =====================
async function loadTeam() {
  try {
    const currentUser = getUser();
    const isTechLead = currentUser && currentUser.role_name === 'tech_lead';

    // Tampilkan kolom Actions hanya untuk Tech Lead
    const thActions = document.getElementById('th-actions');
    if (thActions && isTechLead) {
      thActions.style.display = '';
    }

    const data = await apiFetch('/users');

    const roleLabels = {
      'tech_lead': 'Tech Lead',
      'developer': 'Developer',
      'product_owner': 'Product Owner'
    };

    const rows = data.map(u => {
      const roleBadgeClass = u.role_name === 'tech_lead' ? 'badge-active'
        : u.role_name === 'developer' ? 'badge-planning'
          : 'badge-in_review';

      let actionCell = '';
      if (isTechLead) {
        if (u.id !== currentUser.id) {
          actionCell = `
            <td>
              <button class="btn-edit-role" data-uid="${u.id}" data-uname="${u.name}" data-role-id="${u.role_id}"
                style="padding:6px 14px;border:none;border-radius:var(--radius-md);background:var(--gradient);color:#fff;cursor:pointer;font-size:0.78rem;font-weight:600;box-shadow:0 2px 8px rgba(255,75,43,0.2);transition:all 0.2s">
                Edit Role
              </button>
            </td>`;
        } else {
          actionCell = `<td><span style="color:var(--text-muted);font-size:0.8rem;font-style:italic">— Anda —</span></td>`;
        }
      }

      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:12px">
              <div style="width:32px;height:32px;border-radius:50%;background:var(--gradient);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem">${(u.name || 'U').charAt(0).toUpperCase()}</div>
              <span style="font-weight:600;color:var(--text-primary)">${u.name}</span>
            </div>
          </td>
          <td>${u.email}</td>
          <td><span class="badge ${roleBadgeClass}">${roleLabels[u.role_name] || u.role_name}</span></td>
          <td>${u.is_active ? '<span class="badge badge-done">Active</span>' : '<span class="badge badge-cancelled">Inactive</span>'}</td>
          <td>${fmtDate(u.created_at)}</td>
          ${actionCell}
        </tr>
      `;
    });
    renderTable('data-tbody', rows, 'Belum ada data user');

    // Attach event listeners untuk tombol Edit Role
    if (isTechLead) {
      setupRoleEditModal();
    }

  } catch (err) { showToast('Gagal memuat team: ' + err.message, 'error'); }
}

// ---------- Role Edit Modal Logic ----------
function setupRoleEditModal() {
  const overlay = document.getElementById('role-modal-overlay');
  const form = document.getElementById('role-edit-form');
  const closeBtn = document.getElementById('role-modal-close');
  const cancelBtn = document.getElementById('role-modal-cancel');

  if (!overlay || !form) return;

  // Event delegation: click tombol "Edit Role"
  document.querySelectorAll('.btn-edit-role').forEach(btn => {
    btn.addEventListener('click', () => {
      const userId = btn.dataset.uid;
      const userName = btn.dataset.uname;
      const roleId = btn.dataset.roleId;

      document.getElementById('role-edit-user-id').value = userId;
      document.getElementById('role-edit-user-name').textContent = userName;
      document.getElementById('role-edit-select').value = roleId;
      overlay.classList.add('active');
    });
  });

  // Close modal
  const closeModal = () => overlay.classList.remove('active');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  // Handle Delete Button in Modal
  const deleteBtn = document.getElementById('role-modal-delete');
  if (deleteBtn) {
    // Need to clear old event listeners to avoid multiple fires if setupRoleEditModal is called multiple times
    const newDeleteBtn = deleteBtn.cloneNode(true);
    deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
    
    newDeleteBtn.addEventListener('click', () => {
      const userId = document.getElementById('role-edit-user-id').value;
      if (userId) {
        closeModal();
        deleteItem('users', userId);
      }
    });
  }

  // Submit role change
  form.onsubmit = async (e) => {
    e.preventDefault();
    const userId = document.getElementById('role-edit-user-id').value;
    const newRoleId = document.getElementById('role-edit-select').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    try {
      await apiFetch(`/users/${userId}/role`, {
        method: 'PUT',
        body: { role_id: parseInt(newRoleId) }
      });

      showToast('Role berhasil diubah!', 'success');
      closeModal();
      loadTeam(); // Reload data
    } catch (err) {
      showToast(err.message || 'Gagal mengubah role', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Simpan';
    }
  };
}

// ===================== SHARED LOADERS =====================
async function loadSprintOptions() {
  const sel = document.getElementById('select-sprint');
  if (!sel) return;
  try {
    const data = await apiFetch('/sprints');
    sel.innerHTML = '<option value="">-- Pilih Sprint --</option>' +
      data.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  } catch { /* silent */ }
}

async function loadUserOptions() {
  const sel = document.getElementById('select-user');
  if (!sel) return;
  try {
    const data = await apiFetch('/users');
    sel.innerHTML = '<option value="">-- Pilih User --</option>' +
      data.map(u => `<option value="${u.id}">${u.name}</option>`).join('');
  } catch { /* silent */ }
}
