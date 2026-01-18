const db = require("../db");
const {
  loginValidation,
  registerValidation,
} = require("../middlewares/validations/validation");
const jwt = require("jsonwebtoken");
const {
  hashingPassword,
  verifyPassword,
} = require("../services/auth/auth.services");

module.exports = {
  getMeData: async (req, res, next) => {
    try {
      const { userId } = req;

      if (!userId) {
        return res.status(400).json({ message: "userId is required!" });
      }

      const loggedInUser = await db.user.findFirst({
        where: {
          id: userId,
          deleted: false,
        },
      });

      return res.status(200).json(loggedInUser);
    } catch (err) {
      console.log("error", err);
      return res.status(500).json({ message: "Internal server error!", err });
    }
  },

  registerUser: async (req, res, next) => {
    try {
      await registerValidation(req.body);
      const ipAddress = (
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress ||
        ""
      )
        .split(",")[0]
        .trim();

      const checkEmailExist = await db.user.findFirst({
        where: { deleted: false, email: req?.body?.email },
      });

      if (checkEmailExist) {
        return res.status(400).json({ message: "User already Exists" });
      } else {
        const hashedPassword = await hashingPassword({
          password: req.body.password,
        });

        // created UserName id
        const createdUser = await db.user.create({
          data: {
            name: req?.body?.name,
            email: req?.body?.email,
            password: hashedPassword,
            lastSignInIp: ipAddress,
          },
        });
        return res.status(200).json({
          message: "User created successfully!",
          user: { ...createdUser, password: req.body.password },
        });
      }
    } catch (err) {
      console.log("error", err.message);
      return res.status(500).json({ message: "Internal server error!", err });
    }
  },

  loginUser: async (req, res, next) => {
    try {
      await loginValidation(req?.body);

      const user = await db.user.findUnique({
        where: { email: req?.body?.email, deleted: false },
      });

      if (user) {
        const validPass = await verifyPassword({
          commingPassword: req?.body?.password,
          usersPassword: user?.password,
        });

        if (validPass) {
          const token = jwt.sign({ id: user?.id }, process.env.TOKEN_SECRET);
          return res.status(200).json({
            message: "successfully logged in",
            token: token,
            user: {
              id: user?.id,
              email: user?.email,
              role: user?.role,
              name: user?.name,
            },
          });
        } else {
          return res.status(400).json({ message: "Invalid password or email" });
        }
      } else {
        return res.status(400).json({ message: "User does not exist" });
      }
    } catch (err) {
      console.log("err", err);
      return res.status(500).json({ message: "Internal server error!", err });
    }
  },
};
