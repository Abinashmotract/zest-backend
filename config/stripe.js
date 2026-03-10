// const Stripe = require("stripe");

// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// module.exports = stripe;


const Stripe = require("stripe");
const { getSecret } = require("./secrets");

let stripe = null;

const getStripe = () => {
  if (!stripe) {
    const stripeKey = getSecret("STRIPE_SECRET_KEY");

    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY not found in secrets manager");
    }

    stripe = new Stripe(stripeKey);
  }

  return stripe;
};

module.exports = getStripe;