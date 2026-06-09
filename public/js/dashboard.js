/* ========================================
   dashboard.js — Dashboard logic + Chart.js
   ======================================== */

// SVG icon strings (Lucide icons)
const ICONS = {
  users: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  zap: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  checkSquare: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  bug: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>',
  trendingUp: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
  messageSquare: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
};

// Chart instances (supaya bisa di-destroy saat refresh)
let velocityChart, pieChart, cycleTimeChart, reopenChart;

// Cached data for PDF report
let cachedOverview = {};
let cachedWorkload = [];

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;

  setupSidebar();
  loadDashboard();

  document.getElementById('refresh-btn').addEventListener('click', loadDashboard);
  document.getElementById('download-report-btn').addEventListener('click', generatePDFReport);
});

// ---------- Sidebar Setup ----------
function setupSidebar() {
  const user = getUser();
  const isProductOwner = user && user.role_name === 'product_owner';

  if (user) {
    document.getElementById('user-avatar').textContent = (user.name || 'U').charAt(0).toUpperCase();
    document.getElementById('user-name').textContent = user.name || 'User';
    document.getElementById('user-role').textContent = (user.role_name || 'user').replace('_', ' ');
  }

  // Highlight active link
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

  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    clearAuth();
    window.location.href = '/login.html';
  });
}

// ---------- Load All Dashboard Data ----------
async function loadDashboard() {
  try {
    const [overview, velocity, cycleTime, bugReopen, taskDist, workload] = await Promise.allSettled([
      apiFetch('/dashboard/overview'),
      apiFetch('/dashboard/velocity'),
      apiFetch('/dashboard/cycle-time'),
      apiFetch('/dashboard/bug-reopen-rate'),
      apiFetch('/dashboard/task-distribution'),
      apiFetch('/dashboard/team-workload'),
    ]);

    if (overview.status === 'fulfilled') {
      cachedOverview = overview.value;
      renderOverview(overview.value);
    }
    if (velocity.status === 'fulfilled') renderVelocityChart(velocity.value);
    if (taskDist.status === 'fulfilled') renderPieChart(taskDist.value);
    if (cycleTime.status === 'fulfilled') renderCycleTimeChart(cycleTime.value);
    if (bugReopen.status === 'fulfilled') renderReopenChart(bugReopen.value);
    if (workload.status === 'fulfilled') {
      cachedWorkload = workload.value;
      renderWorkload(workload.value);
    }
  } catch (err) {
    showToast('Gagal memuat data: ' + err.message, 'error');
  }
}

// ---------- Render Overview Stat Cards ----------
function renderOverview(data) {
  const stats = [
    { icon: ICONS.users, label: 'Active Users', value: data.total_users || 0, color: '#ff416c' },
    { icon: ICONS.zap, label: 'Active Sprints', value: data.active_sprints || 0, color: '#ff4b2b' },
    { icon: ICONS.checkSquare, label: 'Tasks Completed', value: (data.completed_tasks || 0) + '/' + (data.total_tasks || 0), color: '#3b82f6' },
    { icon: ICONS.bug, label: 'Open Bugs', value: data.open_bugs || 0, color: '#ef4444' },
    { icon: ICONS.trendingUp, label: 'In Progress', value: data.in_progress_tasks || 0, color: '#f59e0b' },
    { icon: ICONS.messageSquare, label: 'Standups Today', value: data.today_standups || 0, color: '#8b5cf6' },
  ];

  const grid = document.getElementById('stat-grid');
  grid.innerHTML = stats.map((s, i) => `
    <div class="stat-card" style="animation-delay: ${i * 60}ms">
      <div class="stat-card__icon" style="background: ${s.color}15; color: ${s.color}">
        ${s.icon}
      </div>
      <div>
        <div class="stat-card__value">${s.value}</div>
        <div class="stat-card__label">${s.label}</div>
      </div>
    </div>
  `).join('');
}

// ---------- Helper: pastikan canvas selalu ada ----------
function ensureCanvas(canvasId) {
  let canvas = document.getElementById(canvasId);
  if (canvas && canvas.tagName === 'CANVAS') {
    // Hapus pesan empty jika masih ada
    const wrapper = canvas.parentElement;
    const emptyDiv = wrapper.querySelector('.chart-empty');
    if (emptyDiv) emptyDiv.remove();
    canvas.style.display = '';
    return canvas;
  }
  // Canvas hilang — cari wrapper-nya dan buat ulang canvas
  document.querySelectorAll('.chart-card').forEach(card => {
    const wrapper = card.querySelector('div[style*="height"]');
    if (!wrapper) return;
    // Cek apakah wrapper ini dulu punya canvas ini (lewat chart-empty atau sisa elemen)
    const emptyDiv = wrapper.querySelector('.chart-empty');
    if (emptyDiv) {
      wrapper.innerHTML = `<canvas id="${canvasId}"></canvas>`;
      canvas = document.getElementById(canvasId);
    }
  });
  return canvas;
}

function showChartEmpty(canvasId, message) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  canvas.style.display = 'none';
  // Hapus empty div lama jika ada
  const wrapper = canvas.parentElement;
  const oldEmpty = wrapper.querySelector('.chart-empty');
  if (oldEmpty) oldEmpty.remove();
  // Tambahkan pesan empty baru
  const emptyDiv = document.createElement('div');
  emptyDiv.className = 'chart-empty';
  emptyDiv.textContent = message;
  wrapper.appendChild(emptyDiv);
}

// ---------- Velocity Bar Chart ----------
function renderVelocityChart(data) {
  const ctx = ensureCanvas('velocity-chart');
  if (!ctx) return;
  if (velocityChart) velocityChart.destroy();

  if (!data.length) {
    showChartEmpty('velocity-chart', 'Belum ada data velocity');
    return;
  }
  ctx.style.display = '';

  velocityChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.sprint_name),
      datasets: [
        { label: 'Planned', data: data.map(d => d.velocity_planned), backgroundColor: '#ff416c', borderRadius: 4 },
        { label: 'Actual', data: data.map(d => d.computed_actual), backgroundColor: '#22c55e', borderRadius: 4 },
      ]
    },
    options: chartOptions('Sprint Velocity')
  });
}

// ---------- Task Distribution Pie Chart ----------
function renderPieChart(data) {
  const ctx = ensureCanvas('pie-chart');
  if (!ctx) return;
  if (pieChart) pieChart.destroy();

  const statusLabels = { backlog: 'Backlog', todo: 'To Do', in_progress: 'In Progress', in_review: 'In Review', done: 'Done' };
  const colors = ['#64748b', '#3b82f6', '#f59e0b', '#a855f7', '#22c55e'];

  if (!data.length) {
    showChartEmpty('pie-chart', 'Belum ada data distribusi');
    return;
  }
  ctx.style.display = '';

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: data.map(d => statusLabels[d.status] || d.status),
      datasets: [{
        data: data.map(d => d.count),
        backgroundColor: colors,
        borderWidth: 0,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, font: { family: 'Inter', size: 12 } } }
      },
      cutout: '60%',
    }
  });
}

// ---------- Cycle Time Area Chart ----------
function renderCycleTimeChart(data) {
  const ctx = ensureCanvas('cycletime-chart');
  if (!ctx) return;
  if (cycleTimeChart) cycleTimeChart.destroy();

  if (!data.length) {
    showChartEmpty('cycletime-chart', 'Belum ada data cycle time');
    return;
  }
  ctx.style.display = '';

  cycleTimeChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => d.sprint_name),
      datasets: [{
        label: 'Avg Cycle Time (jam)',
        data: data.map(d => d.avg_cycle_time_hours),
        borderColor: '#ff416c',
        backgroundColor: 'rgba(255,65,108,0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#ff416c',
      }]
    },
    options: chartOptions('Cycle Time')
  });
}

// ---------- Bug Reopen Count Stacked Bar Chart ----------
function renderReopenChart(data) {
  const ctx = ensureCanvas('reopen-chart');
  if (!ctx) return;
  if (reopenChart) reopenChart.destroy();

  if (!data.length) {
    showChartEmpty('reopen-chart', 'Belum ada data reopen');
    return;
  }
  ctx.style.display = '';

  reopenChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.sprint_name),
      datasets: [
        {
          label: 'Total Bugs',
          data: data.map(d => d.total_bugs),
          backgroundColor: '#64748b',
          borderRadius: 4,
        },
        {
          label: 'Reopened Bugs',
          data: data.map(d => d.reopened_bugs),
          backgroundColor: '#ef4444',
          borderRadius: 4,
        },
        {
          label: 'Total Reopens',
          data: data.map(d => d.total_reopens),
          backgroundColor: '#f59e0b',
          borderRadius: 4,
        }
      ]
    },
    options: {
      ...chartOptions('Bug Reopen'),
      plugins: {
        ...chartOptions('Bug Reopen').plugins,
        tooltip: {
          ...chartOptions('Bug Reopen').plugins.tooltip,
          callbacks: {
            afterBody: function (context) {
              const idx = context[0].dataIndex;
              const d = data[idx];
              return `Reopen Rate: ${d.reopen_rate_percent}%`;
            }
          }
        }
      }
    }
  });
}

// ---------- Team Workload Table ----------
function renderWorkload(data) {
  const tbody = document.getElementById('workload-tbody');
  if (!tbody) return;

  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted); font-style:italic; padding:40px">Belum ada data workload</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(m => `
    <tr>
      <td style="color:var(--text-primary); font-weight:500">${m.user_name}</td>
      <td>${m.assigned_tasks}</td>
      <td><span class="badge badge-in_progress">${m.in_progress_tasks}</span></td>
      <td><span class="badge badge-done">${m.completed_tasks}</span></td>
      <td>${m.total_story_points}</td>
      <td>${m.open_bugs > 0
      ? '<span class="badge badge-open">' + m.open_bugs + '</span>'
      : '<span style="color:var(--text-muted)">0</span>'
    }</td>
    </tr>
  `).join('');
}

// ---------- Chart.js default options ----------
function chartOptions(title) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { padding: 16, usePointStyle: true, font: { family: 'Inter', size: 12 } }
      },
      tooltip: {
        backgroundColor: '#fff',
        titleColor: '#1a1a2e',
        bodyColor: '#555',
        borderColor: 'rgba(0,0,0,0.1)',
        borderWidth: 1,
        cornerRadius: 10,
        titleFont: { family: 'Inter', weight: '600' },
        bodyFont: { family: 'Inter' },
        padding: 12,
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(0,0,0,0.04)' },
        ticks: { font: { family: 'Inter', size: 12 }, color: '#999' }
      },
      y: {
        grid: { color: 'rgba(0,0,0,0.04)' },
        ticks: { font: { family: 'Inter', size: 12 }, color: '#999' },
        beginAtZero: true,
      }
    }
  };
}

// ---------- Generate PDF Report ----------
async function generatePDFReport() {
  const btn = document.getElementById('download-report-btn');
  const originalHTML = btn.innerHTML;

  btn.disabled = true;
  btn.innerHTML = '<span class="auth-spinner"></span> Generating...';

  try {
    // Capture chart canvases as base64 PNG
    const charts = {};

    const velocityCanvas = document.getElementById('velocity-chart');
    if (velocityCanvas && velocityCanvas.tagName === 'CANVAS') {
      charts.velocity = velocityCanvas.toDataURL('image/png');
    }

    const pieCanvas = document.getElementById('pie-chart');
    if (pieCanvas && pieCanvas.tagName === 'CANVAS') {
      charts.taskDistribution = pieCanvas.toDataURL('image/png');
    }

    const cycleCanvas = document.getElementById('cycletime-chart');
    if (cycleCanvas && cycleCanvas.tagName === 'CANVAS') {
      charts.cycleTime = cycleCanvas.toDataURL('image/png');
    }

    const reopenCanvas = document.getElementById('reopen-chart');
    if (reopenCanvas && reopenCanvas.tagName === 'CANVAS') {
      charts.bugReopen = reopenCanvas.toDataURL('image/png');
    }

    // Send to server
    const token = getToken();
    const response = await fetch('/api/reports/pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token,
      },
      body: JSON.stringify({
        overview: cachedOverview,
        charts: charts,
        workload: cachedWorkload,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      throw new Error(errData?.message || 'Gagal generate report');
    }

    // Download the PDF
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = `MonitorApp_Report_${dateStr}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);

    showToast('Report berhasil di-download!', 'success');
  } catch (err) {
    showToast(err.message || 'Gagal generate report', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}
