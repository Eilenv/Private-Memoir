const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const FONT_DIR = path.join(__dirname, '../../fonts');
const PDF_DIR = path.join(__dirname, '../../storage/pdfs');
const FONT_REGULAR = path.join(FONT_DIR, 'NotoSansSC-Regular.ttf');
const FONT_BOLD = path.join(FONT_DIR, 'NotoSansSC-Bold.ttf');

/**
 * @param {string} title - 回忆录标题
 * @param {Array<{title: string, content: string}>|string} content - 章节数组或纯文本
 * @param {string} orderNo - 订单号，用作文件名
 * @returns {Promise<string>} 生成的PDF文件路径
 */
async function generatePDF(title, content, orderNo) {
  // 确保输出目录存在
  if (!fs.existsSync(PDF_DIR)) {
    fs.mkdirSync(PDF_DIR, { recursive: true });
  }

  const outputPath = path.join(PDF_DIR, `${orderNo}.pdf`);
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 60, bottom: 60, left: 60, right: 60 },
    bufferPages: true,
  });

  const writeStream = fs.createWriteStream(outputPath);
  doc.pipe(writeStream);

  // 注册中文字体
  doc.registerFont('Chinese', FONT_REGULAR);
  doc.registerFont('Chinese-Bold', FONT_BOLD);

  // ---- 封面 ----
  doc.font('Chinese-Bold').fontSize(32).fillColor('#1a1a1a');
  doc.moveDown(6);
  doc.text(title, { align: 'center' });

  doc.moveDown(4);
  doc.font('Chinese').fontSize(14).fillColor('#666');
  doc.text('私人记忆回忆录', { align: 'center' });

  doc.moveDown(2);
  doc.text(new Date().toLocaleDateString('zh-CN'), { align: 'center' });

  // ---- 正文 ----
  doc.addPage();

  // 标准化章节格式
  let chapters = [];
  if (Array.isArray(content)) {
    chapters = content;
  } else if (typeof content === 'string') {
    // 支持 markdown 风格的章节分隔
    const parts = content.split(/^##\s+/m).filter(Boolean);
    chapters = parts.map((part) => {
      const lines = part.trim().split('\n');
      const chTitle = lines[0].trim();
      const chBody = lines.slice(1).join('\n').trim();
      return { title: chTitle, content: chBody || chTitle };
    });
  }

  chapters.forEach((chapter, idx) => {
    if (idx > 0) doc.addPage();

    // 章节标题
    doc.font('Chinese-Bold').fontSize(22).fillColor('#1a1a1a');
    doc.text(chapter.title || `第 ${idx + 1} 章`, { align: 'left' });
    doc.moveDown(1.5);

    // 章节正文，1.5 行距 (lineGap 近似 0.5 * fontSize)
    const bodyFontSize = 12;
    doc.font('Chinese').fontSize(bodyFontSize).fillColor('#333');
    doc.lineGap(bodyFontSize * 0.5);
    doc.text(chapter.content || '', { align: 'justify' });
  });

  // ---- 页脚页码 ----
  const range = doc.bufferedPageRange();
  for (let i = 1; i < range.count; i++) {
    doc.switchToPage(i);
    doc.font('Chinese').fontSize(9).fillColor('#999');
    doc.text(`${i} / ${range.count - 1}`, 0, doc.page.height - 40, {
      align: 'center',
    });
  }

  doc.end();

  return new Promise((resolve, reject) => {
    writeStream.on('finish', () => resolve(outputPath));
    writeStream.on('error', reject);
  });
}

module.exports = { generatePDF };
