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

/**
 * Generates and downloads (or opens print dialog for) a structured business cover letter PDF
 * matching the standard 4-paragraph template layout.
 */
export const exportCoverLetterPdf = (letter, { print = false } = {}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 20;
  const left = 20;
  const maxWidth = 170;

  const writeText = (text, { size = 10.5, bold = false, italic = false, underline = false, gap = 5 } = {}) => {
    if (!text) return;
    const style = bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'normal';
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    doc.setTextColor(20, 20, 20);

    const lines = doc.splitTextToSize(String(text), maxWidth);
    for (const line of lines) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, left, y);
      if (underline) {
        const w = doc.getTextWidth(line);
        doc.line(left, y + 0.8, left + w, y + 0.8);
      }
      y += size * 0.44 + 1.2;
    }
    y += gap - 3;
  };

  // Candidate Details
  const c = letter.candidateDetails || {};
  writeText(c.name || 'Candidate Name', { size: 11, bold: true, gap: 4 });
  if (c.address) writeText(c.address, { size: 10, gap: 3 });
  if (c.phone) writeText(c.phone, { size: 10, gap: 3 });
  if (c.email) writeText(c.email, { size: 10, gap: 6 });

  y += 3;
  writeText(letter.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), {
    size: 10,
    gap: 6,
  });

  // Employer Details
  const e = letter.employerDetails || {};
  y += 2;
  if (e.companyName) writeText(e.companyName, { size: 10.5, bold: true, gap: 3 });
  if (e.recruiterTitle) writeText(e.recruiterTitle, { size: 10, gap: 3 });
  if (e.address) writeText(e.address, { size: 10, gap: 3 });
  if (e.contact) writeText(e.contact, { size: 10, gap: 6 });

  y += 4;
  writeText(letter.salutation || 'Dear Hiring Manager,', { size: 10.5, gap: 6 });

  y += 2;
  writeText(letter.subjectLine || 'Re: Job Application', { size: 10.5, bold: true, underline: true, gap: 7 });

  // 4 Structured Paragraphs
  y += 2;
  writeText(letter.paragraph1Reason, { size: 10.5, gap: 6 });
  y += 2;
  writeText(letter.paragraph2Interest, { size: 10.5, gap: 6 });
  y += 2;
  writeText(letter.paragraph3Persuasion, { size: 10.5, gap: 6 });
  y += 2;
  writeText(letter.paragraph4Closing, { size: 10.5, gap: 8 });

  // Sign-off
  y += 4;
  writeText(letter.signOff || 'Kind Regards,', { size: 10.5, italic: true, gap: 10 });
  y += 6;
  writeText(c.name || 'Candidate Name', { size: 10.5, bold: true, gap: 4 });

  if (print) {
    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  } else {
    const safeRole = (letter.subjectLine || 'cover-letter')
      .replace(/^Re:\s*/i, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .toLowerCase();
    doc.save(`${safeRole}-cover-letter.pdf`);
  }
};
