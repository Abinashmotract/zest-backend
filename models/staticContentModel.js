const mongoose = require("mongoose");

const staticContentSchema = new mongoose.Schema({
    section: {
    type: String,
    enum: ['About Us', 'Terms & Conditions', 'Privacy Policy'],
    required: true,
    unique: true
  },
    content:{
        type:String,
        required:true
    }
}, {timestamps:true}
);

module.exports = mongoose.model("StaticContent", staticContentSchema);
