const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    orderId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Order",
        required:true
    },
    pickupPartnerRating:{
        type:Number,
        required:true
    },
    deliveryPartnerRating:{
        type:Number,
        required:true
    },
    orderRating:{
        type:Number,
        required:true
    },
    comments:{
        type:String
    },      
} ,{timestamps:true}
);

module.exports = mongoose.model("feedback",feedbackSchema)