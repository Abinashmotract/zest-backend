const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    addressType: {
      type: String,
      enum: ["Home", "Work", "Other"],
      default: "Home",
    },

    currentAddress: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
      },
      coordinates: {
        type: [Number], 
        required: true,
      },
    },

    zipCode: {
      type: String,
      required: true,
    },
    houseNumber: String,
    streetName: String,
    area: String,
    landmark: String,
    city: {
      type: String,
      required: true,
    },
    state: {
      type: String,
      required: true,
    },

    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

addressSchema.index({ currentAddress: "2dsphere" });

const Address = mongoose.model("Address", addressSchema);
module.exports = Address;
