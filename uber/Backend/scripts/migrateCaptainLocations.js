// Create this file: scripts/migrateCaptainLocations.js
// Run it ONCE to update existing captain records

const mongoose = require('mongoose');
require('dotenv').config();

async function migrateCaptainLocations() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        const db = mongoose.connection.db;
        const captains = await db.collection('captains').find({}).toArray();

        console.log(`Found ${captains.length} captains to migrate`);

        for (let captain of captains) {
            // Check if using old location format
            if (captain.location && captain.location.ltd !== undefined) {
                const oldLat = captain.location.ltd || 0;
                const oldLng = captain.location.lng || 0;

                // Convert to GeoJSON format
                const newLocation = {
                    type: 'Point',
                    coordinates: [oldLng, oldLat] // [longitude, latitude]
                };

                await db.collection('captains').updateOne(
                    { _id: captain._id },
                    { $set: { location: newLocation } }
                );

                console.log(`✓ Migrated captain: ${captain.email}`);
            } 
            // If location doesn't exist, set default (Mumbai coordinates)
            else if (!captain.location || !captain.location.type) {
                await db.collection('captains').updateOne(
                    { _id: captain._id },
                    { 
                        $set: { 
                            location: {
                                type: 'Point',
                                coordinates: [72.8777, 19.0760] // Mumbai
                            }
                        } 
                    }
                );
                console.log(`✓ Added default location for captain: ${captain.email}`);
            }
        }

        console.log('✅ Migration completed successfully!');
        
        // Recreate index
        await db.collection('captains').dropIndex('location_2dsphere').catch(() => {});
        await db.collection('captains').createIndex({ location: '2dsphere' });
        console.log('✅ 2dsphere index created');

        await mongoose.disconnect();
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

migrateCaptainLocations();