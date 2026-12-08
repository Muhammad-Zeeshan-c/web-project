import { jsPDF } from 'jspdf';

export const exportAtsReportPdf = (analysis) => {
  const doc = new jsPDF();
  const { result, fileName, createdAt } = analysis;
  let y = 18;

  const addLine = (text, { size = 10, bold = false, color = [30, 41, 59], gap = 6 } = {}) => {
    doc.setFontSize(size);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text || ''), 176);
    for (const line of lines) {
      if (y > 278) {
        doc.addPage();
        y = 18;
      }
      doc.text(line, 16, y);
      y += size * 0.45 + 1.5;
    }
    y += gap - 3;
  };

  addLine('Ace.IT — ATS Resume Analysis Report', { size: 16, bold: true, color: [5, 150, 105], gap: 5 });
  addLine(`File: ${fileName}  |  Date: ${new Date(createdAt).toLocaleDateString()}`, {
    size: 9,
    color: [100, 116, 139],
    gap: 6,
  });
  addLine(`ATS Score: ${result.atsScore}/100  |  Detected Role: ${result.detectedRole || 'N/A'}`, {
    size: 12,
    bold: true,
    gap: 5,
  });
  addLine(result.summary, { size: 10, gap: 7 });

  if (result.strongPoints?.length) {
    addLine('Strong Points', { size: 12, bold: true, gap: 4 });
    result.strongPoints.forEach((p) => addLine(`• ${p}`, { size: 10, gap: 3 }));
    y += 3;
  }

  if (result.missingKeywords?.length) {
    addLine('Missing Keywords', { size: 12, bold: true, gap: 4 });
    result.missingKeywords.forEach((k) =>
      addLine(`• [${k.priority.toUpperCase()}] ${k.keyword}${k.context ? ` — ${k.context}` : ''}`, {
        size: 10,
        gap: 3,
      })
    );
    y += 3;
  }

  if (result.formattingIssues?.length) {
    addLine('Formatting Issues', { size: 12, bold: true, gap: 4 });
    result.formattingIssues.forEach((i) =>
      addLine(`• [${i.severity.toUpperCase()}] ${i.title}: ${i.description}`, { size: 10, gap: 3 })
    );
    y += 3;
  }

  if (result.complianceIssues?.length) {
    addLine('ATS Compliance Issues', { size: 12, bold: true, gap: 4 });
    result.complianceIssues.forEach((i) =>
      addLine(`• [${i.severity.toUpperCase()}] ${i.title}: ${i.description}`, { size: 10, gap: 3 })
    );
    y += 3;
  }

  if (result.improvements?.length) {
    addLine('Prioritized Improvements', { size: 12, bold: true, gap: 4 });
    result.improvements.forEach((imp) =>
      addLine(`• [${imp.priority.toUpperCase()}] ${imp.title}: ${imp.action}`, { size: 10, gap: 3 })
    );
  }

  const safeName = (fileName || 'resume').replace(/\.pdf$/i, '');
  doc.save(`${safeName}-aceit-ats-report.pdf`);
};
