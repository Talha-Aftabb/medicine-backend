const jwt = require("jsonwebtoken");
const db = require("../../db");

const authMiddleware = (allowedRoles) => async (req, res, next) => {
  const authHeader = req.header("Authorization");
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : req.header("auth-token"); // fallback if using custom header

  if (!token) return res.status(401).json({ message: "Access denied" });

  try {
    const decoded = jwt.verify(token, process.env.TOKEN_SECRET);
    const { id } = decoded;

    const validUser = await db.user.findFirst({
      where: { id },
    });

    if (!validUser) return res.status(403).json({ message: "Invalid user!" });
    if (validUser.deleted)
      return res.status(403).json({ message: "User not exists" });

    req.userId = id;

    return allowedRoles.includes(validUser.role)
      ? next()
      : res.status(403).json({ message: "Access denied!" });
  } catch (err) {
    console.log("JWT error:", err);
    return res.status(400).json({ message: "Invalid token!" });
  }
};

module.exports = { authMiddleware };
