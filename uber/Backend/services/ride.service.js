const rideModel = require('../models/ride.model');
const mapsService = require('./maps.service');
const { sendMessageToSocketId } = require('../socket');
const crypto = require('crypto');

// Generate OTP function
function generateOTP(length) {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
        otp += digits[Math.floor(Math.random() * 10)];
    }
    return otp;
}

// Get fare function
async function getFare(pickup, destination) {
    if (!pickup || !destination) {
        throw new Error('Pickup and destination are required');
    }

    try {
        const distanceTime = await mapsService.getDistanceTime(pickup, destination);
        
        const baseFare = {
            auto: 30,
            car: 50,
            moto: 20
        };

        const perKmRate = {
            auto: 10,
            car: 15,
            moto: 8
        };

        const perMinuteRate = {
            auto: 2,
            car: 3,
            moto: 1.5
        };

        const distanceInKm = distanceTime.distance.value / 1000;
        const durationInMinutes = distanceTime.duration.value / 60;

        const fare = {
            auto: Math.round(baseFare.auto + (distanceInKm * perKmRate.auto) + (durationInMinutes * perMinuteRate.auto)),
            car: Math.round(baseFare.car + (distanceInKm * perKmRate.car) + (durationInMinutes * perMinuteRate.car)),
            moto: Math.round(baseFare.moto + (distanceInKm * perKmRate.moto) + (durationInMinutes * perMinuteRate.moto))
        };

        return fare;
    } catch (error) {
        console.error('Error calculating fare:', error);
        throw error;
    }
}

module.exports.getFare = getFare;

module.exports.createRide = async ({
    user, pickup, destination, vehicleType
}) => {
    if (!user || !pickup || !destination || !vehicleType) {
        throw new Error('All fields are required');
    }

    try {
        console.log('🚗 Creating ride...', { user, pickup, destination, vehicleType });

        const fare = await getFare(pickup, destination);
        console.log('💰 Fare calculated:', fare);

        const pickupCoordinates = await mapsService.getAddressCoordinate(pickup);
        console.log('📍 Pickup coordinates:', pickupCoordinates);

        const captains = await mapsService.getCaptainsInTheRadius(
            pickupCoordinates.lat,
            pickupCoordinates.lng,
            20
        );

        console.log(`👥 Captains found in radius: ${captains.length}`);

        const ride = await rideModel.create({
            user,
            pickup,
            destination,
            fare: fare[vehicleType],
            vehicleType,
            otp: generateOTP(4)
        });

        console.log('✅ Ride created:', ride._id);

        if (captains.length > 0) {
            let sentCount = 0;
            captains.forEach(captain => {
                if (captain.socketId) {
                    console.log(`📤 Sending ride to captain: ${captain.fullname.firstname}, Socket: ${captain.socketId}`);
                    const sent = sendMessageToSocketId(captain.socketId, {
                        event: 'new-ride',
                        data: {
                            _id: ride._id,
                            pickup: ride.pickup,
                            destination: ride.destination,
                            fare: ride.fare,
                            vehicleType: ride.vehicleType,
                            otp: ride.otp,
                            user: {
                                fullname: user.fullname
                            }
                        }
                    });
                    if (sent) sentCount++;
                } else {
                    console.log(`⚠️ Captain ${captain.fullname.firstname} has no socketId`);
                }
            });
            console.log(`✅ Sent ride notification to ${sentCount}/${captains.length} captains`);
        } else {
            console.log('⚠️ No captains available in the area');
        }

        return ride;
    } catch (error) {
        console.error('❌ Error creating ride:', error);
        throw error;
    }
};

module.exports.confirmRide = async ({ rideId, captain }) => {
    if (!rideId || !captain) {
        throw new Error('Ride ID and captain are required');
    }

    try {
        const ride = await rideModel.findOneAndUpdate(
            {
                _id: rideId,
                status: 'pending'
            },
            {
                status: 'accepted',
                captain: captain._id
            },
            { new: true }
        ).populate('user').populate('captain');

        if (!ride) {
            throw new Error('Ride not found or already accepted');
        }

        console.log('✅ Ride confirmed:', ride._id);
        console.log('👤 User socketId:', ride.user.socketId);

        // CRITICAL: Notify user that ride was accepted
        if (ride.user.socketId) {
            console.log(`📤 Sending ride-confirmed to user socket: ${ride.user.socketId}`);
            
            const sent = sendMessageToSocketId(ride.user.socketId, {
                event: 'ride-confirmed',
                data: {
                    _id: ride._id,
                    pickup: ride.pickup,
                    destination: ride.destination,
                    fare: ride.fare,
                    vehicleType: ride.vehicleType,
                    otp: ride.otp,
                    status: ride.status,
                    captain: {
                        _id: ride.captain._id,
                        fullname: ride.captain.fullname,
                        vehicle: ride.captain.vehicle,
                        phone: ride.captain.phone
                    }
                }
            });

            if (sent) {
                console.log('✅ ride-confirmed event sent to user successfully');
            } else {
                console.log('❌ Failed to send ride-confirmed to user');
            }
        } else {
            console.log('⚠️ User has no socketId, cannot send notification');
        }

        return ride;
    } catch (error) {
        console.error('Error confirming ride:', error);
        throw error;
    }
};

module.exports.startRide = async ({ rideId, otp }) => {
    if (!rideId || !otp) {
        throw new Error('Ride ID and OTP are required');
    }

    try {
        const ride = await rideModel.findOne({
            _id: rideId,
            otp: otp
        }).populate('user').populate('captain');

        if (!ride) {
            throw new Error('Invalid OTP or ride not found');
        }

        if (ride.status !== 'accepted') {
            throw new Error('Ride is not in accepted state');
        }

        ride.status = 'ongoing';
        await ride.save();

        console.log('✅ Ride started:', ride._id);

        // Notify user that ride has started
        if (ride.user.socketId) {
            console.log(`📤 Sending ride-started to user socket: ${ride.user.socketId}`);
            
            sendMessageToSocketId(ride.user.socketId, {
                event: 'ride-started',
                data: {
                    _id: ride._id,
                    pickup: ride.pickup,
                    destination: ride.destination,
                    fare: ride.fare,
                    status: ride.status,
                    otp: ride.otp,
                    captain: {
                        _id: ride.captain._id,
                        fullname: ride.captain.fullname,
                        vehicle: ride.captain.vehicle,
                        phone: ride.captain.phone
                    }
                }
            });
        }

        return ride;
    } catch (error) {
        console.error('Error starting ride:', error);
        throw error;
    }
};

module.exports.endRide = async ({ rideId, captain }) => {
    if (!rideId || !captain) {
        throw new Error('Ride ID and captain are required');
    }

    try {
        const ride = await rideModel.findOne({
            _id: rideId,
            captain: captain._id,
            status: 'ongoing'
        }).populate('user').populate('captain');

        if (!ride) {
            throw new Error('Ride not found or not ongoing');
        }

        ride.status = 'completed';
        await ride.save();

        console.log('✅ Ride ended:', ride._id);

        // Notify user that ride has ended
        if (ride.user.socketId) {
            console.log(`📤 Sending ride-ended to user socket: ${ride.user.socketId}`);
            
            sendMessageToSocketId(ride.user.socketId, {
                event: 'ride-ended',
                data: {
                    _id: ride._id,
                    fare: ride.fare,
                    status: ride.status
                }
            });
        }

        return ride;
    } catch (error) {
        console.error('Error ending ride:', error);
        throw error;
    }
};