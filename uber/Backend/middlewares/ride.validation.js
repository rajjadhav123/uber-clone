const { body, query } = require('express-validator');

module.exports.createRideValidation = [
    body('pickup').isString().isLength({ min: 3 }).withMessage('Invalid pickup address'),
    body('destination').isString().isLength({ min: 3 }).withMessage('Invalid destination address'),
    body('vehicleType').isIn(['auto', 'car', 'moto']).withMessage('Invalid vehicle type')
];

module.exports.getFareValidation = [
    query('pickup').isString().isLength({ min: 3 }).withMessage('Invalid pickup address'),
    query('destination').isString().isLength({ min: 3 }).withMessage('Invalid destination address')
];

module.exports.confirmRideValidation = [
    body('rideId').isMongoId().withMessage('Invalid ride id')
];

module.exports.startRideValidation = [
    query('rideId').isMongoId().withMessage('Invalid ride id'),
    query('otp').isString().isLength({ min: 4, max: 4 }).withMessage('Invalid OTP')
];

module.exports.endRideValidation = [
    body('rideId').isMongoId().withMessage('Invalid ride id')
];