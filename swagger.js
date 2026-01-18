const swaggerJSDoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Medicine Backend API",
      version: "1.0.0",
      description: "API documentation for Medicine Backend project",
    },
    servers: [
      {
        url: "http://localhost:5002",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./routes/*.js"], // adjust if routes are elsewhere
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
