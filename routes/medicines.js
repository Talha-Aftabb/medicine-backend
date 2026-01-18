const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middlewares/auth/auth.middleware");
const { Role } = require("@prisma/client");
const {
  createMedicine,
  getMedicines,
  getMedicineById,
  updateMedicine,
  deleteMedicine,
} = require("../controllers/medicines.controller");
const upload = require("../services/multer/multer.service");

/**
 * @swagger
 * /medicines:
 *   post:
 *     summary: Create a new medicine (Admin only)
 *     tags: [Medicines]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               discount:
 *                 type: number
 *               categoryId:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Medicine created successfully
 */
router.post(
  "/",
  authMiddleware([Role.ADMIN]),
  upload.single("image"),
  createMedicine
);

/**
 * @swagger
 * /medicines:
 *   get:
 *     summary: Get all medicines
 *     tags: [Medicines]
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
 *       - name: search
 *         in: query
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of medicines
 */
router.get("/", getMedicines);

/**
 * @swagger
 * /medicines/{id}:
 *   get:
 *     summary: Get medicine by ID
 *     tags: [Medicines]
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Medicine details
 */
router.get("/:id", getMedicineById);

/**
 * @swagger
 * /medicines/{id}:
 *   patch:
 *     summary: Update medicine (Admin only)
 *     tags: [Medicines]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               discount:
 *                 type: number
 *               categoryId:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Medicine updated successfully
 */
router.patch(
  "/:id",
  authMiddleware([Role.ADMIN]),
  upload.single("image"),
  updateMedicine
);

/**
 * @swagger
 * /medicines/{id}:
 *   delete:
 *     summary: Delete medicine (Admin only)
 *     tags: [Medicines]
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
 *         description: Medicine deleted successfully
 */
router.delete("/:id", authMiddleware([Role.ADMIN]), deleteMedicine);

module.exports = router;
