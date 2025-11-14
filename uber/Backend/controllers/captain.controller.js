const captainModel = require('../models/captain.model');
const captainService = require('../services/captain.service');
const blackListTokenModel = require('../models/blackListToken.model');
const { validationResult } = require('express-validator');


module.exports.registerCaptain = async (req, res, next) => {

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { fullname, email, password, vehicle } = req.body;

    const isCaptainAlreadyExist = await captainModel.findOne({ email });

    if (isCaptainAlreadyExist) {
        return res.status(400).json({ message: 'Captain already exist' });
    }


    const hashedPassword = await captainModel.hashPassword(password);

    const captain = await captainService.createCaptain({
        firstname: fullname.firstname,
        lastname: fullname.lastname,
        email,
        password: hashedPassword,
        color: vehicle.color,
        plate: vehicle.plate,
        capacity: vehicle.capacity,
        vehicleType: vehicle.vehicleType
    });

    const token = captain.generateAuthToken();

    res.status(201).json({ token, captain });

}

module.exports.loginCaptain = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const captain = await captainModel.findOne({ email }).select('+password');

    if (!captain) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await captain.comparePassword(password);

    if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = captain.generateAuthToken();

    res.cookie('token', token);

    res.status(200).json({ token, captain });
}

module.exports.getCaptainProfile = async (req, res, next) => {
    res.status(200).json({ captain: req.captain });
}

module.exports.logoutCaptain = async (req, res, next) => {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[ 1 ];

    await blackListTokenModel.create({ token });

    res.clearCookie('token');

    res.status(200).json({ message: 'Logout successfully' });
}

// In your captain.controller.js or wherever you update location

module.exports.updateLocation = async (req, res) => {
    try {
        const { lat, lng } = req.body;

        if (!lat || !lng) {
            return res.status(400).json({ message: 'Latitude and longitude are required' });
        }

        // Update captain location in GeoJSON format
        const captain = await captainModel.findByIdAndUpdate(
            req.captain._id,
            {
                location: {
                    type: 'Point',
                    coordinates: [lng, lat] // [longitude, latitude] - ORDER MATTERS!
                }
            },
            { new: true }
        );

        res.status(200).json({ 
            message: 'Location updated successfully',
            location: captain.location 
        });

    } catch (error) {
        console.error('Error updating location:', error);
        res.status(500).json({ message: error.message });
    }
};

// Example: Update location via Socket.IO
// socket.on('update-location', async (data) => {
//     const { lat, lng } = data;
//     await captainModel.findByIdAndUpdate(captainId, {
//         location: {
//             type: 'Point',
//             coordinates: [lng, lat]
//         }
//     });
// });


module.exports.updateLocation = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { location } = req.body;

    try {
        const captain = await captainModel.findByIdAndUpdate(
            req.captain._id,
            {
                location: {
                    ltd: location.ltd,
                    lng: location.lng
                }
            },
            { new: true }
        );

        return res.status(200).json({
            message: 'Location updated successfully',
            captain
        });
    } catch (error) {
        console.error('Error updating location:', error);
        return res.status(500).json({ message: error.message });
    }
};