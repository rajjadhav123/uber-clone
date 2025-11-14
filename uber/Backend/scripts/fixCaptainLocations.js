// Backend/scripts/fixCaptainLocations.js
const mongoose = require('mongoose');
const path = require('path');

// Load .env from parent directory (Backend folder)
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Import model AFTER dotenv is loaded
const captainModel = require('../models/captain.model');

async function fixCaptainLocations() {
    try {
        // Check if DB_CONNECT exists
        if (!process.env.DB_CONNECT) {
            console.error('❌ DB_CONNECT not found in .env file!');
            console.log('Make sure your .env file has: DB_CONNECT=your_mongodb_url');
            process.exit(1);
        }

        console.log('Connecting to database...');
        await mongoose.connect(process.env.DB_CONNECT);
        console.log('✅ Connected to DB');

        // Mumbai coordinates as default: [longitude, latitude]
        const defaultLocation = {
            type: 'Point',
            coordinates: [72.8777, 19.0760] // [lng, lat] - Mumbai
        };

        // First, check current captains
        const allCaptainsBefore = await captainModel.find({}).select('fullname email location');
        console.log(`\n📊 Found ${allCaptainsBefore.length} captains in database`);
        
        console.log('\n📍 Current captain locations:');
        allCaptainsBefore.forEach(captain => {
            console.log(`- ${captain.fullname.firstname} (${captain.email}): ${JSON.stringify(captain.location)}`);
        });

        // Update all captains without proper location
        console.log('\n🔄 Updating captains with invalid locations...');
        const result = await captainModel.updateMany(
            {
                $or: [
                    { 'location.coordinates': { $exists: false } },
                    { 'location.coordinates': [0, 0] },
                    { 'location.coordinates': null },
                    { 'location.type': { $ne: 'Point' } }
                ]
            },
            {
                $set: { location: defaultLocation }
            }
        );

        console.log(`✅ Updated ${result.modifiedCount} captains with default Mumbai location`);

        // Show all captains with their updated locations
        const allCaptainsAfter = await captainModel.find({}).select('fullname email location');
        console.log('\n📍 Updated captain locations:');
        allCaptainsAfter.forEach(captain => {
            console.log(`- ${captain.fullname.firstname} (${captain.email}): [${captain.location.coordinates[0]}, ${captain.location.coordinates[1]}]`);
        });

        console.log('\n✅ Done!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

fixCaptainLocations();

// TO RUN THIS:
// Make sure you're in the Backend folder, then run:
// node scripts/fixCaptainLocations.js