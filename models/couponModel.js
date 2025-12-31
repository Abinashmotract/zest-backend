const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    couponCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },

    percentageOff: {
      type: Number,
      required: true,
      min: 1,
      max: 100
    },
    validFrom: {
      type: Date,
      required: true
    },

    validTill: {
      type: Date,
      required: true
    },

    usageLimit: {
      type: Number,
      required: true,
      min: 1
    },

    usageCount: {
      type: Number,
      default: 0
    },

    usedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

couponSchema.pre("save", function (next) {
  if (this.validTill <= this.validFrom) {
    return next(new Error("validTill must be after validFrom"));
  }
  next();
});

module.exports = mongoose.model("Coupon", couponSchema);
