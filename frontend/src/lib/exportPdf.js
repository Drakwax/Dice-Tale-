import { jsPDF } from "jspdf";

export function exportStoryAsPdf(story) {
  const doc = new jsPDF({
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 56;
  const marginY = 64;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = marginY;

  // Cover
  doc.setFont("courier", "bold");
  doc.setFontSize(10);
  doc.text("// UNDERGROUND STORY ARCHIVE", marginX, cursorY);
  cursorY += 32;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  const titleLines = doc.splitTextToSize((story.title || "UNTITLED").toUpperCase(), contentWidth);
  doc.text(titleLines, marginX, cursorY);
  cursorY += titleLines.length * 30 + 12;

  doc.setFont("courier", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(`GENRE     : ${story.genre || "-"}`, marginX, cursorY); cursorY += 14;
  doc.text(`SIZE      : ${(story.size || "-").toUpperCase()}`, marginX, cursorY); cursorY += 14;
  doc.text(`DICE ROLL : ${story.dice ?? "-"}`, marginX, cursorY); cursorY += 14;
  doc.text(`WORDS     : ${story.word_count ?? "-"}`, marginX, cursorY); cursorY += 14;
  doc.text(`TOPIC     : ${story.topic || "-"}`, marginX, cursorY); cursorY += 28;
  doc.setTextColor(0);

  // Chapters
  (story.chapters || []).forEach((ch, idx) => {
    doc.addPage();
    cursorY = marginY;
    doc.setFont("courier", "bold");
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`[CHAPTER ${String(idx + 1).padStart(2, "0")} // ${String(story.chapters.length).padStart(2, "0")}]`, marginX, cursorY);
    cursorY += 24;
    doc.setTextColor(0);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    const cTitle = doc.splitTextToSize((ch.title || "").toUpperCase(), contentWidth);
    doc.text(cTitle, marginX, cursorY);
    cursorY += cTitle.length * 22 + 14;

    doc.setFont("courier", "normal");
    doc.setFontSize(11);
    const body = doc.splitTextToSize(ch.content || "", contentWidth);
    body.forEach((line) => {
      if (cursorY > pageHeight - marginY) {
        doc.addPage();
        cursorY = marginY;
      }
      doc.text(line, marginX, cursorY);
      cursorY += 16;
    });
  });

  const safeTitle = (story.title || "story").replace(/[^a-z0-9-_]+/gi, "_").toLowerCase();
  doc.save(`${safeTitle}.pdf`);
}
