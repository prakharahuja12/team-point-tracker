import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MemberLeaderboardRow, TeamLeaderboardRow } from './types';

function formatExportDate(date: Date): { display: string; fileStamp: string } {
  const display = date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return { display, fileStamp: `${y}-${m}-${d}` };
}

function drawScoreboardHeader(
  doc: jsPDF,
  subtitle: string,
  dateDisplay: string
): void {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Deep navy banner matching app theme (#0B1426)
  doc.setFillColor(11, 20, 38);
  doc.rect(0, 0, pageWidth, 32, 'F');

  // Electric lime bottom accent rule (#C6F432)
  doc.setFillColor(198, 244, 50);
  doc.rect(0, 31, pageWidth, 1.5, 'F');

  // App Title
  doc.setTextColor(242, 245, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('TEAM POINTS TRACKER', 14, 15);

  // Subtitle
  doc.setTextColor(198, 244, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(subtitle.toUpperCase(), 14, 24);

  // Generated date (top-right)
  doc.setTextColor(138, 151, 178);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated ${dateDisplay}`, pageWidth - 14, 24, { align: 'right' });
}

function drawSummaryCards(
  doc: jsPDF,
  cards: { label: string; value: string }[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const gap = 4;
  const usableWidth = pageWidth - marginX * 2;
  const cardWidth = (usableWidth - gap * (cards.length - 1)) / cards.length;
  const topY = 39;
  const cardHeight = 18;

  cards.forEach((card, index) => {
    const x = marginX + index * (cardWidth + gap);
    doc.setFillColor(244, 247, 252);
    doc.setDrawColor(214, 222, 235);
    doc.roundedRect(x, topY, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(card.label.toUpperCase(), x + 4, topY + 6.5);

    doc.setTextColor(11, 20, 38);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    const truncated =
      card.value.length > 26 ? `${card.value.slice(0, 24)}...` : card.value;
    doc.text(truncated, x + 4, topY + 14);
  });

  return topY + cardHeight + 7;
}

function addPageFooters(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 226, 236);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Team Points Tracker · Official Standings Summary', 14, pageHeight - 8);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 8, {
      align: 'right',
    });
  }
}

export function exportMemberLeaderboardPdf(rows: MemberLeaderboardRow[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { display, fileStamp } = formatExportDate(new Date());

  drawScoreboardHeader(doc, 'Member Leaderboard Standings', display);

  const totalPoints = rows.reduce((sum, r) => sum + r.totalPoints, 0);
  const topMember =
    rows.length > 0 && rows[0].totalPoints > 0
      ? `${rows[0].name} (${rows[0].totalPoints} pts)`
      : 'No leader yet';

  const startY = drawSummaryCards(doc, [
    { label: 'Top Scorer', value: topMember },
    { label: 'Total Members', value: String(rows.length) },
    { label: 'Combined Points', value: `${totalPoints} pts` },
  ]);

  const tableRows = rows.map((row) => {
    let rankLabel = `#${row.rank}`;
    if (row.totalPoints > 0) {
      if (row.rank === 1) rankLabel = '#1 (Gold)';
      else if (row.rank === 2) rankLabel = '#2 (Silver)';
      else if (row.rank === 3) rankLabel = '#3 (Bronze)';
    }
    return [
      rankLabel,
      row.name,
      row.teamName,
      String(row.completedCount),
      `${row.totalPoints} pts`,
    ];
  });

  autoTable(doc, {
    startY,
    head: [['Rank', 'Member Name', 'Team', 'Tasks Done', 'Total Points']],
    body: tableRows,
    margin: { left: 14, right: 14, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: [17, 28, 51],
      textColor: [242, 245, 250],
      fontStyle: 'bold',
      fontSize: 9,
      cellPadding: 3.5,
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      fontSize: 9.5,
      cellPadding: 3.2,
      lineColor: [222, 228, 238],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      3: { halign: 'right', cellWidth: 24 },
      4: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body') {
        const row = rows[hookData.row.index];
        if (row && row.rank === 1 && row.totalPoints > 0) {
          hookData.cell.styles.fillColor = [240, 250, 212];
          if (hookData.column.index === 0 || hookData.column.index === 4) {
            hookData.cell.styles.textColor = [11, 20, 38];
          }
        }
      }
    },
  });

  addPageFooters(doc);
  doc.save(`member-leaderboard-${fileStamp}.pdf`);
}

export function exportTeamLeaderboardPdf(rows: TeamLeaderboardRow[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { display, fileStamp } = formatExportDate(new Date());

  drawScoreboardHeader(doc, 'Team Leaderboard Standings', display);

  const totalPoints = rows.reduce((sum, r) => sum + r.totalPoints, 0);
  const leadingTeam =
    rows.length > 0 && rows[0].totalPoints > 0
      ? `${rows[0].teamName} (${rows[0].totalPoints} pts)`
      : 'No leader yet';

  const startY = drawSummaryCards(doc, [
    { label: 'Leading Team', value: leadingTeam },
    { label: 'Total Teams', value: String(rows.length) },
    { label: 'Combined Points', value: `${totalPoints} pts` },
  ]);

  const tableRows = rows.map((row) => [
    row.rank === 1 && row.totalPoints > 0 ? '#1 (Leader)' : `#${row.rank}`,
    row.teamName,
    row.mentorName?.trim() || '—',
    String(row.memberCount),
    `${row.totalPoints} pts`,
  ]);

  autoTable(doc, {
    startY,
    head: [['Rank', 'Team Name', 'Mentor', 'Members', 'Total Points']],
    body: tableRows,
    margin: { left: 14, right: 14, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: [17, 28, 51],
      textColor: [242, 245, 250],
      fontStyle: 'bold',
      fontSize: 9,
      cellPadding: 3.5,
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      fontSize: 9.5,
      cellPadding: 3.2,
      lineColor: [222, 228, 238],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      3: { halign: 'right', cellWidth: 22 },
      4: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body') {
        const row = rows[hookData.row.index];
        if (row && row.rank === 1 && row.totalPoints > 0) {
          hookData.cell.styles.fillColor = [240, 250, 212];
          if (hookData.column.index === 0 || hookData.column.index === 4) {
            hookData.cell.styles.textColor = [11, 20, 38];
          }
        }
      }
    },
  });

  addPageFooters(doc);
  doc.save(`team-leaderboard-${fileStamp}.pdf`);
}
