const express = require("express");
const router = express.Router();
const { Role } = require("@prisma/client");
const { authMiddleware } = require("../middlewares/auth/auth.middleware");
const {
  createReview,
  getReviews,
  getReviewById,
  updateReview,
  deleteReview,
} = require("../controllers/review.controller");

/**
 * @swagger
 * /reviews:
 *   post:
 *     summary: Create a new review (Customer only)
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rating, comment, userId, medicineId]
 *             properties:
 *               rating:
 *                 type: integer
 *                 example: 5
 *               comment:
 *                 type: string
 *                 example: "Great medicine, really effective!"
 *               userId:
 *                 type: string
 *               medicineId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Review created successfully
 */
router.post("/", authMiddleware([Role.CUSTOMER]), createReview);

/**
 * @swagger
 * /reviews:
 *   get:
 *     summary: Get all reviews
 *     tags: [Reviews]
 *     parameters:
 *       - name: skip
 *         in: query
 *         schema:
 *           type: integer
 *           default: 0
 *       - name: take
 *         in: query
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of reviews
 */
router.get("/", getReviews);

/**
 * @swagger
 * /reviews/{id}:
 *   get:
 *     summary: Get a review by ID
 *     tags: [Reviews]
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Review details
 */
router.get("/:id", getReviewById);

/**
 * @swagger
 * /reviews/{id}:
 *   patch:
 *     summary: Update a review (Customer only)
 *     tags: [Reviews]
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
 *               rating:
 *                 type: integer
 *                 example: 4
 *               comment:
 *                 type: string
 *                 example: "Updated review text"
 *     responses:
 *       200:
 *         description: Review updated successfully
 */
router.patch("/:id", authMiddleware([Role.CUSTOMER]), updateReview);

/**
 * @swagger
 * /reviews/{id}:
 *   delete:
 *     summary: Delete review (Admin or Customer who created)
 *     tags: [Reviews]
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
 *         description: Review deleted successfully
 */
router.delete(
  "/:id",
  authMiddleware([Role.ADMIN, Role.CUSTOMER]),
  deleteReview
);

module.exports = router;
