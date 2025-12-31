const DeviceToken = require('../models/deviceTokenModel');

exports.createDeviceToken = async (req, res) => {
    try {
        const { deviceToken, userType } = req.body;
        const deviceType = req.headers.platform;
        const userId = req.user._id;

        if (!deviceToken || !deviceType || !userType) {
            return res.status(400).json({
                status: 400,
                success: false,
                message: "Device token, platform and user type are required.",
                data: []
            });
        }

        if (!["android", "ios"].includes(deviceType.toLowerCase())) {
            return res.status(400).json({
                status: 400,
                success: false,
                message: "Invalid platform type. Use 'android' or 'ios'.",
                data: []
            });
        }

        const updateData = {
            deviceType: deviceType.toLowerCase(),
            userType: userType.toLowerCase()
        };

        const updatedToken = await DeviceToken.findOneAndUpdate(
            { userId, deviceToken },
            { $set: updateData },
            { new: true, upsert: true }
        );

        return res.status(201).json({
            status: 201,
            success: true,
            message: "Device token saved successfully.",
            data: [updatedToken]
        });
    } catch (error) {
        console.error("Error saving device token:", error);
        return res.status(500).json({
            status: 500,
            success: false,
            message: "Internal Server Error.",
            data: []
        });
    }
};