const { Role } = require("@prisma/client");
const { authMiddleware } = require("../middlewares/auth/auth.middleware");
const {
  getAllCustomers,
  updateCustomer,
  deleteCustomer,
  adminCreateCustomer,
} = require("../controllers/user.controller");
const router = require("express").Router();

/**
 * @swagger
 * /users/customers:
 *   get:
 *     summary: Get all customers (Admin only)
 *     description: Returns a paginated list of all customers. Supports search by name or email.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: skip
 *         in: query
 *         description: Number of records to skip (for pagination)
 *         required: false
 *         schema:
 *           type: integer
 *           example: 0
 *       - name: take
 *         in: query
 *         description: Number of records to return (for pagination)
 *         required: false
 *         schema:
 *           type: integer
 *           example: 10
 *       - name: search
 *         in: query
 *         description: Search term to filter customers by name or email
 *         required: false
 *         schema:
 *           type: string
 *           example: john
 *     responses:
 *       200:
 *         description: Successfully fetched list of customers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: "b238a31c-3c3b-42da-b1e5-490aa22b77e7"
 *                       name:
 *                         type: string
 *                         example: "John Doe"
 *                       email:
 *                         type: string
 *                         example: "john@example.com"
 *                       role:
 *                         type: string
 *                         example: "CUSTOMER"
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                         example: "2025-10-27T19:00:00.000Z"
 *                 count:
 *                   type: integer
 *                   example: 42
 *                 nextFrom:
 *                   type: integer
 *                   example: 10
 *       401:
 *         description: Unauthorized (token missing or invalid)
 *       403:
 *         description: Access denied (non-admin users)
 *       500:
 *         description: Internal server error
 */
router.get("/customers", authMiddleware([Role.ADMIN]), getAllCustomers);

/**
 * @swagger
 * /users/customer/{id}:
 *   patch:
 *     summary: Update customer name (Admin only)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Customer ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *     responses:
 *       200:
 *         description: Customer name updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Customer updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Customer not found
 */
router.patch("/customer/:id", authMiddleware([Role.ADMIN]), updateCustomer);

/**
 * @swagger
 * /users/customer/{id}:
 *   delete:
 *     summary: Delete a customer (Admin only)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the customer to delete
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Customer deleted successfully
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Customer not found
 */
router.delete("/customer/:id", authMiddleware([Role.ADMIN]), deleteCustomer);

/**
 * @swagger
 * /users/customer:
 *   post:
 *     summary: Create a customer (Admin only)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 example: secret123
 *     responses:
 *       201:
 *         description: Customer created successfully
 *       400:
 *         description: Missing fields or user exists
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Internal server error
 */
router.post("/customer", authMiddleware([Role.ADMIN]), adminCreateCustomer);

module.exports = router;
