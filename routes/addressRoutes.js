const express = require('express');
const router = express.Router();
const verifyToken = require("../middleware/verifyAuthToken");
const {
    addAddress,
    getUserAddresses,
    deleteAddress,
    updateAddress,
    getAddressById
} = require('../controllers/addressController');

router.post('/add', verifyToken(['user']), addAddress);
router.get('/getAddresses/:userId', verifyToken(['user', 'admin']), getUserAddresses);
router.delete('/delete/:id', verifyToken(['user']), deleteAddress);
router.put('/update/:id', verifyToken(['user']), updateAddress);
router.get('/getAddress/:id', verifyToken(['user', 'admin']), getAddressById);
module.exports = router;