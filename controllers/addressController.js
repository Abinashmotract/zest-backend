const Address = require("../models/addressModel");

exports.addAddress = async (req, res) => {
  try {
    const {
      userId,
      addressType,
      houseNumber,
      streetName,
      area,
      landmark,
      city,
      state,
      zipCode,
      longitude,
      latitude,
    } = req.body;

    const parsedLongitude = parseFloat(longitude);
    const parsedLatitude = parseFloat(latitude);
    if (isNaN(parsedLongitude) || isNaN(parsedLatitude)) {
      return res.status(400).json({ message: "Invalid coordinates provided." });
    }

    const address = await Address.create({
      userId,
      addressType: addressType || "Home",
      currentAddress: {
        type: "Point",
        coordinates: [parsedLongitude, parsedLatitude],
      },
      zipCode,
      houseNumber,
      streetName,
      area,
      landmark,
      city,
      state,
      isDefault: true,
    });

    res.status(201).json({
      message: "Address added successfully.",
      addressId: address._id,
    });
  } catch (err) {
    console.error("Add Address Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getUserAddresses = async (req, res) => {
  try {
    const { userId } = req.params;
    const addresses = await Address.find({ userId });
    res.status(200).json({
      message: "Addresses retrieved successfully.",
      addresses,
    });
  } catch (err) {
    console.error("Get User Addresses Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Address.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Address not found." });
    }
    res.status(200).json({ message: "Address deleted successfully." });
    } catch (err) {
    console.error("Delete Address Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (updates.longitude && updates.latitude) {
      const parsedLongitude = parseFloat(updates.longitude);
      const parsedLatitude = parseFloat(updates.latitude);
        if (isNaN(parsedLongitude) || isNaN(parsedLatitude)) {  
        return res.status(400).json({ message: "Invalid coordinates provided." });
        }
        updates.currentAddress = {
        type: "Point",
        coordinates: [parsedLongitude, parsedLatitude],
      };
      delete updates.longitude;
      delete updates.latitude;
    }
    const address = await Address.findByIdAndUpdate(id, updates, { new: true });
    if (!address) {
      return res.status(404).json({ message: "Address not found." });
    }
    res.status(200).json({
      message: "Address updated successfully.",
      address,
    });
  } catch (err) {
    console.error("Update Address Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getAddressById = async (req, res) => {
  try {
    const { id } = req.params;
    const address = await Address.findById(id);
    if (!address) {
      return res.status(404).json({ message: "Address not found." });
    }   
    res.status(200).json({
      message: "Address retrieved successfully.",
      address,
    });
  } catch (err) {
    console.error("Get Address By ID Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};
