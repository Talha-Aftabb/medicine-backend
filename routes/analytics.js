const express = require("express");
const router = express.Router();
const { Role } = require("@prisma/client");
const { authMiddleware } = require("../middlewares/auth/auth.middleware");
const { getAnalytics } = require("../controllers/analytics.controller");

/**
 * @swagger
 * /analytics:
 *   get:
 *     summary: Get or generate analytics for a specific month and year
 *     tags: [Analytics]
 *     description: Calculates total sales, total orders, and new customers for the provided month and year. If analytics already exist, they are updated.
 *     parameters:
 *       - name: month
 *         in: query
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *         description: Month number (1-12)
 *       - name: year
 *         in: query
 *         required: true
 *         schema:
 *           type: integer
 *           example: 2023
 *         description: Year number
 *     responses:
 *       200:
 *         description: Analytics fetched or generated successfully
 */
router.get("/", authMiddleware([Role.ADMIN]), getAnalytics);

module.exports = router;
