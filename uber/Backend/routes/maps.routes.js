const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth.middleware');
const { query } = require('express-validator');
const mapsService = require('../services/maps.service');
const { validationResult } = require('express-validator');

// Get autocomplete suggestions
router.get('/get-suggestions',
    authMiddleware.authUser,
    [
        query('input').isString().isLength({ min: 3 }).withMessage('Input must be at least 3 characters')
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        try {
            const { input } = req.query;
            const suggestions = await mapsService.getAutoCompleteSuggestions(input);
            res.status(200).json(suggestions);
        } catch (error) {
            console.error('Error getting suggestions:', error);
            res.status(500).json({ message: error.message });
        }
    }
);

// Get coordinates for an address
router.get('/get-coordinates',
    authMiddleware.authUser,
    [
        query('address').isString().isLength({ min: 3 }).withMessage('Address is required')
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        try {
            const { address } = req.query;
            const coordinates = await mapsService.getAddressCoordinate(address);
            res.status(200).json(coordinates);
        } catch (error) {
            console.error('Error getting coordinates:', error);
            res.status(500).json({ message: error.message });
        }
    }
);

module.exports = router;