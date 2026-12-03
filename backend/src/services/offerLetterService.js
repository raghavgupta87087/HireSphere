const PDFDocument = require('pdfkit');

const generateOfferLetterPdf = ({
  candidateName,
  candidateEmail,
  companyName,
  companyLocation,
  jobTitle,
  jobType,
  salary,
  startDate,
  recruiterName,
  notes,
}) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 54, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header banner
    doc
      .fillColor('#0f172a')
      .fontSize(22)
      .font('Helvetica-Bold')
      .text(companyName || 'HireSphere Partner Company', { align: 'left' });

    if (companyLocation) {
      doc.fontSize(10).font('Helvetica').fillColor('#475569').text(companyLocation);
    }

    doc.moveDown(0.5);
    doc.moveTo(54, doc.y).lineTo(541, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1.2);

    doc
      .fontSize(16)
      .font('Helvetica-Bold')
      .fillColor('#1e293b')
      .text('OFFICIAL OFFER OF EMPLOYMENT', { align: 'center' });

    doc.moveDown(1.2);
    doc.fontSize(11).font('Helvetica').fillColor('#334155');
    doc.text(`Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`);
    doc.moveDown(0.8);
    doc.text(`Dear ${candidateName},`);
    doc.moveDown(0.6);

    doc.text(
      `We are pleased to offer you the position of ${jobTitle} (${jobType || 'Full-Time'}) at ${companyName}. Following your interviews and evaluation, our hiring team is excited to welcome you aboard.`,
      { lineGap: 4 }
    );

    doc.moveDown(1);
    doc.font('Helvetica-Bold').text('Offer Summary:');
    doc.font('Helvetica').moveDown(0.3);
    doc.text(`• Position: ${jobTitle}`);
    doc.text(`• Candidate: ${candidateName} (${candidateEmail})`);
    doc.text(`• Compensation: ${salary || 'As discussed in final interview'}`);
    doc.text(`• Proposed Start Date: ${startDate || 'To be mutually confirmed'}`);
    doc.text(`• Location: ${companyLocation || 'Remote / Office'}`);

    if (notes) {
      doc.moveDown(0.8);
      doc.font('Helvetica-Bold').text('Additional Terms & Notes:');
      doc.font('Helvetica').text(notes, { lineGap: 3 });
    }

    doc.moveDown(1);
    doc.text(
      'Please review the details above and confirm your acceptance through the HireSphere platform or by replying to our recruitment team.',
      { lineGap: 4 }
    );

    doc.moveDown(2);
    doc.text('Sincerely,');
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').text(recruiterName || 'Hiring Team');
    doc.font('Helvetica').text(companyName);

    doc.moveDown(2);
    doc
      .fontSize(8)
      .fillColor('#94a3b8')
      .text('Generated via HireSphere ATS Offer Management', { align: 'center' });

    doc.end();
  });

module.exports = { generateOfferLetterPdf };
