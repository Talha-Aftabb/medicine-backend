const Joi = require("@hapi/joi");

module.exports = {
  registerValidation: (data) => {
    const Schema = Joi.object({
      name: Joi.string().required(),
      email: Joi.string().required().email(),
      password: Joi.string().min(8).required(),
    });
    return Schema.validateAsync(data);
  },

  loginValidation: (data) => {
    const Schema = Joi.object({
      email: Joi.string().required().email(),
      password: Joi.string().min(8).required(),
    });

    return Schema.validateAsync(data);
  },
};
