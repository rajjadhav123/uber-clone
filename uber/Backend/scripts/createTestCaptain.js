// Create this file: scripts/createTestCaptain.js
// Run it to create test captains for development

const mongoose = require('mongoose');
const captainModel = require('../models/captain.model');
require('dotenv').config();

async function createTestCaptains() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✓ Connected to MongoDB');

        // Clear existing test captains (optional)
        // await captainModel.deleteMany({ email: /test/ });

        // Create test captains at different locations in Mumbai
        const testCaptains = [
            {
                fullname: {
                    firstname: 'Rajesh',
                    lastname: 'Kumar'
                },
                email: 'captain1@test.com',
                password: await captainModel.hashPassword('password123'),
                status: 'active',
                vehicle: {
                    color: 'Black',
                    plate: 'MH-02-AB-1234',
                    capacity: 4,
                    vehicleType: 'car'
                },
                location: {
                    type: 'Point',
                    coordinates: [72.8777, 19.0760] // Mumbai - Colaba [lng, lat]
                }
            },
            {
                fullname: {
                    firstname: 'Suresh',
                    lastname: 'Patil'
                },
                email: 'captain2@test.com',
                password: await captainModel.hashPassword('password123'),
                status: 'active',
                vehicle: {
                    color: 'White',
                    plate: 'MH-01-CD-5678',
                    capacity: 3,
                    vehicleType: 'auto'
                },
                location: {
                    type: 'Point',
                    coordinates: [72.8347, 18.9217] // Mumbai - Gateway of India [lng, lat]
                }
            },
            {
                fullname: {
                    firstname: 'Amit',
                    lastname: 'Shah'
                },
                email: 'captain3@test.com',
                password: await captainModel.hashPassword('password123'),
                status: 'active',
                vehicle: {
                    color: 'Red',
                    plate: 'MH-03-EF-9012',
                    capacity: 2,
                    vehicleType: 'motorcycle'
                },
                location: {
                    type: 'Point',
                    coordinates: [72.8258, 18.9750] // Mumbai - Marine Drive [lng, lat]
                }
            }
        ];

        for (let captainData of testCaptains) {
            // Check if captain already exists
            const exists = await captainModel.findOne({ email: captainData.email });
            if (exists) {
                console.log(`⚠ Captain ${captainData.email} already exists - updating location...`);
                await captainModel.findByIdAndUpdate(exists._id, {
                    location: captainData.location
                });
            } else {
                const captain = await captainModel.create(captainData);
                console.log(`✓ Created captain: ${captain.email} at [${captain.location.coordinates}]`);
            }
        }

        // Verify 2dsphere index exists
        const collection = mongoose.connection.db.collection('captains');
        const indexes = await collection.indexes();
        const hasGeoIndex = indexes.some(idx => idx.name === 'location_2dsphere');
        
        if (!hasGeoIndex) {
            console.log('⚠ Creating 2dsphere index...');
            await collection.createIndex({ location: '2dsphere' });
            console.log('✓ 2dsphere index created');
        } else {
            console.log('✓ 2dsphere index already exists');
        }

        console.log('\n✅ Test captains created successfully!');
        console.log('\nTest captain credentials:');
        console.log('Email: captain1@test.com | Password: password123');
        console.log('Email: captain2@test.com | Password: password123');
        console.log('Email: captain3@test.com | Password: password123');

        await mongoose.disconnect();
        console.log('\n✓ Disconnected from MongoDB');

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

createTestCaptains();