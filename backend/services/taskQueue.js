const db = require('../database');
const openaiService = require('../services/openaiService');
const pdfService = require('../services/pdfService');
const emailService = require('../services/emailService');

/**
 * Starts the generation task for an order
 * @param {string} orderNo - The order number to process
 */
async function startGenerationTask(orderNo) {
  let order;

  try {
    // 1. 从数据库读取订单
    order = await db.getOrderById(orderNo);
    if (!order) {
      throw new Error(`Order ${orderNo} not found`);
    }

    // 2. 状态改为 generating
    await db.updateOrderStatus(orderNo, 'generating');

    // 3. 调用 openaiService 生成文本
    const generatedText = await openaiService.generateText(order);

    // 4. 调用 pdfService 生成 PDF
    const pdfUrl = await pdfService.generatePdf(generatedText, order);

    // 5. 更新订单状态为 completed，存 pdf_url
    await db.updateOrderStatus(orderNo, 'completed', { pdfUrl });

    // 6. 发送 PDF 邮件给用户
    await emailService.sendPDFEmail(order);

    console.log(`Successfully completed generation task for order ${orderNo}`);
  } catch (error) {
    // 7. 失败则状态改为 failed，记录错误信息
    console.error(`Failed to complete generation task for order ${orderNo}:`, error);

    try {
      await db.updateOrderStatus(orderNo, 'failed', { error: error.message });

      // 8. 错误时发邮件给管理员
      await emailService.sendAdminAlert({
        subject: `Generation Task Failed: Order ${orderNo}`,
        message: `The generation task for order ${orderNo} failed with error: ${error.message}\n\nOrder details: ${JSON.stringify(order, null, 2)}`
      });
    } catch (emailError) {
      console.error('Failed to send admin alert email:', emailError);
    }
  }
}

module.exports = { startGenerationTask };