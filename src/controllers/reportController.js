// controllers/reportController.js
const PDFDocument = require('pdfkit');

/**
 * POST /api/reports/pdf
 * Generate PDF report dari data dashboard
 * Body: {
 *   overview: { total_users, active_sprints, ... },
 *   charts: { velocity, taskDistribution, cycleTime, bugReopen } (base64 PNG),
 *   workload: [ { user_name, assigned_tasks, ... } ]
 * }
 */
exports.generatePDF = (req, res) => {
  const { overview, charts, workload } = req.body;

  if (!overview || !charts) {
    return res.status(400).json({ message: 'Data overview dan charts diperlukan' });
  }

  try {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      bufferPages: true,
      info: {
        Title: 'MonitorApp - Dashboard Report',
        Author: req.user.name || 'MonitorApp',
        Subject: 'Laporan Produktivitas Tim Developer',
      }
    });

    // Set response headers
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `MonitorApp_Report_${dateStr}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Pipe PDF ke response
    doc.pipe(res);

    // ========== WARNA ==========
    const primaryColor = '#ff416c';
    const textPrimary = '#1a1a2e';
    const textSecondary = '#555555';
    const textMuted = '#999999';
    const borderColor = '#e5e5e5';

    // ========== HEADER ==========
    doc.rect(0, 0, doc.page.width, 100).fill(primaryColor);

    doc.fontSize(26).font('Helvetica-Bold').fillColor('#ffffff')
      .text('MonitorApp', 40, 28);

    doc.fontSize(11).font('Helvetica').fillColor('rgba(255,255,255,0.85)')
      .text('Dashboard Monitoring Report', 40, 58);

    doc.fontSize(9).fillColor('rgba(255,255,255,0.7)')
      .text(`Generated: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}  |  by ${req.user.name || 'User'}`, 40, 76);

    doc.fillColor(textPrimary);

    // ========== OVERVIEW STATS ==========
    const startY = 120;
    doc.fontSize(14).font('Helvetica-Bold').fillColor(textPrimary)
      .text('Overview', 40, startY);

    doc.moveTo(40, startY + 20).lineTo(555, startY + 20).strokeColor(borderColor).lineWidth(1).stroke();

    const stats = [
      { label: 'Active Users', value: overview.total_users || 0 },
      { label: 'Active Sprints', value: overview.active_sprints || 0 },
      { label: 'Tasks Completed', value: `${overview.completed_tasks || 0}/${overview.total_tasks || 0}` },
      { label: 'Open Bugs', value: overview.open_bugs || 0 },
      { label: 'In Progress', value: overview.in_progress_tasks || 0 },
      { label: 'Standups Today', value: overview.today_standups || 0 },
    ];

    const cardWidth = 82;
    const cardGap = 5;
    const cardStartX = 40;
    const cardY = startY + 30;

    stats.forEach((s, i) => {
      const x = cardStartX + i * (cardWidth + cardGap);
      // Card background
      doc.roundedRect(x, cardY, cardWidth, 55, 4)
        .fillAndStroke('#fafafa', borderColor);
      // Value
      doc.fontSize(18).font('Helvetica-Bold').fillColor(primaryColor)
        .text(String(s.value), x + 4, cardY + 8, { width: cardWidth - 8, align: 'center' });
      // Label
      doc.fontSize(7).font('Helvetica').fillColor(textMuted)
        .text(s.label, x + 4, cardY + 34, { width: cardWidth - 8, align: 'center' });
    });

    // ========== CHARTS ==========
    let currentY = cardY + 75;

    const chartSections = [
      { title: 'Sprint Velocity', key: 'velocity' },
      { title: 'Task Distribution', key: 'taskDistribution' },
      { title: 'Cycle Time (Jam)', key: 'cycleTime' },
      { title: 'Bug Reopen Rate (%)', key: 'bugReopen' },
    ];

    const chartWidth = 245;
    const chartHeight = 160;

    chartSections.forEach((section, i) => {
      const imgData = charts[section.key];
      const col = i % 2; // 0 = kiri, 1 = kanan
      const row = Math.floor(i / 2);
      const x = col === 0 ? 40 : 300;
      const y = currentY + row * (chartHeight + 40);

      // Check if we need a new page
      if (y + chartHeight + 30 > doc.page.height - 40) {
        doc.addPage();
        currentY = 40;
      }

      // Title
      doc.fontSize(10).font('Helvetica-Bold').fillColor(textPrimary)
        .text(section.title, x, y);

      if (imgData) {
        try {
          // Convert base64 to buffer
          const base64Data = imgData.replace(/^data:image\/\w+;base64,/, '');
          const imageBuffer = Buffer.from(base64Data, 'base64');

          doc.image(imageBuffer, x, y + 16, {
            width: chartWidth,
            height: chartHeight - 20,
            fit: [chartWidth, chartHeight - 20],
          });
        } catch (imgErr) {
          doc.fontSize(9).font('Helvetica').fillColor(textMuted)
            .text('Chart tidak tersedia', x, y + 50);
        }
      } else {
        doc.fontSize(9).font('Helvetica').fillColor(textMuted)
          .text('Belum ada data', x, y + 50);
      }
    });

    // ========== TEAM WORKLOAD TABLE ==========
    // Calculate Y position after charts
    const tableStartY = currentY + 2 * (chartHeight + 40) + 20;

    // Check if table fits, otherwise new page
    const needNewPage = tableStartY + 60 > doc.page.height - 40;
    if (needNewPage) {
      doc.addPage();
    }

    const tblY = needNewPage ? 40 : tableStartY;

    doc.fontSize(14).font('Helvetica-Bold').fillColor(textPrimary)
      .text('Team Workload', 40, tblY);

    doc.moveTo(40, tblY + 20).lineTo(555, tblY + 20).strokeColor(borderColor).lineWidth(1).stroke();

    if (workload && workload.length > 0) {
      // Table header
      const colWidths = [140, 70, 80, 80, 80, 65];
      const headers = ['Member', 'Assigned', 'In Progress', 'Completed', 'Story Points', 'Open Bugs'];
      let rowY = tblY + 28;

      // Header row
      doc.fontSize(8).font('Helvetica-Bold').fillColor(textMuted);
      let hx = 40;
      headers.forEach((h, i) => {
        doc.text(h.toUpperCase(), hx, rowY, { width: colWidths[i] });
        hx += colWidths[i];
      });

      rowY += 18;
      doc.moveTo(40, rowY - 4).lineTo(555, rowY - 4).strokeColor(borderColor).lineWidth(0.5).stroke();

      // Data rows
      workload.forEach((m, idx) => {
        // Check if row fits
        if (rowY + 20 > doc.page.height - 40) {
          doc.addPage();
          rowY = 40;
        }

        // Alternate row background
        if (idx % 2 === 0) {
          doc.rect(40, rowY - 4, 515, 20).fill('#fafafa');
        }

        doc.fontSize(9).font('Helvetica').fillColor(textSecondary);
        let rx = 40;
        const rowData = [
          m.user_name || '-',
          String(m.assigned_tasks || 0),
          String(m.in_progress_tasks || 0),
          String(m.completed_tasks || 0),
          String(m.total_story_points || 0),
          String(m.open_bugs || 0),
        ];

        rowData.forEach((cell, ci) => {
          const fontStyle = ci === 0 ? 'Helvetica-Bold' : 'Helvetica';
          const color = ci === 0 ? textPrimary : textSecondary;
          doc.font(fontStyle).fillColor(color)
            .text(cell, rx, rowY, { width: colWidths[ci] });
          rx += colWidths[ci];
        });

        rowY += 20;
      });
    } else {
      doc.fontSize(10).font('Helvetica').fillColor(textMuted)
        .text('Belum ada data workload', 40, tblY + 32);
    }

    // ========== FOOTER ==========
    const pageCount = doc.bufferedPageRange().count;
    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i);
      doc.fontSize(7).font('Helvetica').fillColor(textMuted)
        .text(
          `MonitorApp Report — Page ${i + 1} of ${pageCount}`,
          40,
          doc.page.height - 30,
          { width: doc.page.width - 80, align: 'center' }
        );
    }

    doc.end();

  } catch (err) {
    console.error('PDF generation error:', err);
    // Only send error if headers haven't been sent
    if (!res.headersSent) {
      res.status(500).json({ message: 'Gagal generate PDF', error: err.message });
    }
  }
};
