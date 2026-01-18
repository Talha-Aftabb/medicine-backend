const express = require("express");
const router = express.Router();
const { Role } = require("@prisma/client");
const { authMiddleware } = require("../middlewares/auth/auth.middleware");
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  getOrderSummary,
} = require("../controllers/order.controller");

/**
 * @swagger
 * /order:
 *   post:
 *     summary: Create a new order (Customer)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - customerName
 *               - address
 *               - phone
 *               - orderItems
 *             properties:
 *               email:
 *                 type: string
 *               customerName:
 *                 type: string
 *               address:
 *                 type: string
 *               phone:
 *                 type: string
 *               orderItems:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     medicineId:
 *                       type: string
 *                     quantity:
 *                       type: number
 *     responses:
 *       201:
 *         description: Order created successfully
 */
router.post("/", authMiddleware([Role.CUSTOMER]), createOrder);

/**
 * @swagger
 * /order:
 *   get:
 *     summary: Get all orders (Admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of orders
 */
router.get("/", authMiddleware([Role.ADMIN]), getOrders);

/**
 * @swagger
 * /order/summary:
 *   get:
 *     summary: Get order counts by status (Admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Order summary counts
 */
router.get("/summary", authMiddleware([Role.ADMIN]), getOrderSummary);

/**
 * @swagger
 * /order/{id}:
 *   get:
 *     summary: Get order by ID (Admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order found
 */
router.get("/:id", authMiddleware([Role.ADMIN]), getOrderById);

/**
 * @swagger
 * /order/{id}/status:
 *   patch:
 *     summary: Update order status (Admin only, triggers PostNL shipment if paid)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               orderStatus:
 *                 type: string
 *                 enum: [WAITING_PAYMENT, SENDING, COMPLETE]
 *               paymentStatus:
 *                 type: string
 *                 enum: [WAITING_PAYMENT, PAID]
 *     responses:
 *       200:
 *         description: Order status updated
 */
router.patch("/:id/status", authMiddleware([Role.ADMIN]), updateOrderStatus);

/**
 * @swagger
 * /order/{id}:
 *   delete:
 *     summary: Soft delete order AND order items (Admin only)
 *     description: Only WAITING_PAYMENT orders can be deleted.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order deleted successfully
 */
router.delete("/:id", authMiddleware([Role.ADMIN]), deleteOrder);

module.exports = router;
