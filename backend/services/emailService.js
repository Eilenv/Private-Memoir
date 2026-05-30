const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

// Create transporter using environment variables
const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * Sends PDF email to user
 * @param {Object} order - The order object containing user_email and orderNo
 */
async function sendPDFEmail(order) {
  try {
    const pdfPath = order.pdfUrl; // Assuming pdfUrl contains the path to the PDF file
    const downloadUrl = `${process.env.APP_BASE_URL}/api/download/${order.orderNo}`;

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: order.user_email,
      subject: `您的生成报告已准备好 - 订单号: ${order.orderNo}`,
      html: `
        <h2>您的生成报告已准备就绪</h2>
        <p>感谢您的耐心等待，您的报告已生成完成。</p>
        <p><a href="${downloadUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">点击下载 PDF 报告</a></p>
        <p>或者复制以下链接到浏览器中下载：</p>
        <p>${downloadUrl}</p>
        <p>如有任何问题，请联系我们。</p>
      `,
      attachments: [
        {
          filename: `report-${order.orderNo}.pdf`,
          path: pdfPath
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log(`PDF email sent successfully to ${order.user_email} for order ${order.orderNo}`);
  } catch (error) {
    console.error('Failed to send PDF email:', error);
    throw error;
  }
}

module.exports = { sendPDFEmail };