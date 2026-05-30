const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getOrders, updateOrderStatus, getOrderByOrderNo } = require("../db");

const router = express.Router();

// Middleware to verify admin token
const verifyAdminToken = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({
      success: false,
      error: "Access denied. No token provided."
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: "Invalid token."
    });
  }
};

// POST /api/admin/login
router.post("/login", async (req, res) => {
  try {
    const { password } = req.body;

    // Check if ADMIN_PASSWORD_HASH is set
    if (!process.env.ADMIN_PASSWORD_HASH) {
      console.error("ADMIN_PASSWORD_HASH not set in environment variables");
      return res.status(500).json({
        success: false,
        error: "Server configuration error"
      });
    }

    // Verify password
    const DEMO_MODE = process.env.DEMO_MODE === "true";
    let isValidPassword;
    if (DEMO_MODE) {
      // In DEMO_MODE, compare directly with the demo password
      isValidPassword = password === "demo123";
    } else {
      isValidPassword = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
    }

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: "Invalid password"
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      success: true,
      token,
      message: "Login successful"
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error"
    });
  }
});

// GET /api/admin/orders
router.get("/orders", verifyAdminToken, async (req, res) => {
  try {
    const { status } = req.query;

    // Fetch orders with optional status filtering
    const orders = await getOrders(status ? { status } : {});

    res.json({
      success: true,
      orders
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error"
    });
  }
});

// POST /api/admin/retry/:orderNo
router.post("/retry/:orderNo", verifyAdminToken, async (req, res) => {
  try {
    const { orderNo } = req.params;

    // Get order details
    const order = await getOrderByOrderNo(orderNo);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: "Order not found"
      });
    }

    // Only allow retry for failed orders
    if (order.status !== "failed") {
      return res.status(400).json({
        success: false,
        error: "Order is not in failed state"
      });
    }

    // Trigger retry by updating status to pending
    await updateOrderStatus(orderNo, "pending");

    res.json({
      success: true,
      message: "Order retry initiated successfully"
    });
  } catch (error) {
    console.error("Error retrying order:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error"
    });
  }
});

module.exports = router;