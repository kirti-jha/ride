const axios = require('axios');
const captainModel = require('../models/captain.model');
const { shouldUseMockMaps, isDemoMode } = require('../config/runtime');
const demoStore = require('../store/demo-store');

const demoLocations = [
    { label: 'Connaught Place, New Delhi', ltd: 28.6315, lng: 77.2167 },
    { label: 'India Gate, New Delhi', ltd: 28.6129, lng: 77.2295 },
    { label: 'Rajiv Chowk Metro Station, New Delhi', ltd: 28.6330, lng: 77.2194 },
    { label: 'Khan Market, New Delhi', ltd: 28.6005, lng: 77.2279 },
    { label: 'Cyber Hub, Gurugram', ltd: 28.4959, lng: 77.0882 }
];

function getMapsApiKey() {
    if (!process.env.GOOGLE_MAPS_API) {
        throw new Error('GOOGLE_MAPS_API is not configured');
    }

    return process.env.GOOGLE_MAPS_API;
}

function toRadians(value) {
    return value * (Math.PI / 180);
}

function getDistanceInKm(lat1, lng1, lat2, lng2) {
    const earthRadiusKm = 6371;
    const deltaLat = toRadians(lat2 - lat1);
    const deltaLng = toRadians(lng2 - lng1);
    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2)
        + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2))
        * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadiusKm * c;
}

module.exports.getAddressCoordinate = async (address) => {
    if (shouldUseMockMaps()) {
        const match = demoLocations.find((location) =>
            location.label.toLowerCase().includes(String(address).toLowerCase())
        ) || demoLocations[0];

        return {
            ltd: match.ltd,
            lng: match.lng
        };
    }

    const apiKey = getMapsApiKey();
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;

    try {
        const response = await axios.get(url);
        if (response.data.status === 'OK') {
            const location = response.data.results[ 0 ].geometry.location;
            return {
                ltd: location.lat,
                lng: location.lng
            };
        } else {
            throw new Error('Unable to fetch coordinates');
        }
    } catch (error) {
        console.error(error);
        throw error;
    }
}

module.exports.getDistanceTime = async (origin, destination) => {
    if (!origin || !destination) {
        throw new Error('Origin and destination are required');
    }

    if (shouldUseMockMaps()) {
        const originPoint = await module.exports.getAddressCoordinate(origin);
        const destinationPoint = await module.exports.getAddressCoordinate(destination);
        const deltaLat = Math.abs(originPoint.ltd - destinationPoint.ltd);
        const deltaLng = Math.abs(originPoint.lng - destinationPoint.lng);
        const distanceKm = Math.max(2, Math.round((deltaLat + deltaLng) * 111));
        const durationMinutes = Math.max(8, distanceKm * 3);

        return {
            distance: {
                text: `${distanceKm} km`,
                value: distanceKm * 1000
            },
            duration: {
                text: `${durationMinutes} mins`,
                value: durationMinutes * 60
            }
        };
    }

    const apiKey = getMapsApiKey();

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&key=${apiKey}`;

    try {


        const response = await axios.get(url);
        if (response.data.status === 'OK') {

            if (response.data.rows[ 0 ].elements[ 0 ].status === 'ZERO_RESULTS') {
                throw new Error('No routes found');
            }

            return response.data.rows[ 0 ].elements[ 0 ];
        } else {
            throw new Error('Unable to fetch distance and time');
        }

    } catch (err) {
        console.error(err);
        throw err;
    }
}

module.exports.getAutoCompleteSuggestions = async (input) => {
    if (!input) {
        throw new Error('query is required');
    }

    if (shouldUseMockMaps()) {
        const normalizedInput = String(input).toLowerCase();
        return demoLocations
            .map((location) => location.label)
            .filter((label) => label.toLowerCase().includes(normalizedInput));
    }

    const apiKey = getMapsApiKey();
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}`;

    try {
        const response = await axios.get(url);
        if (response.data.status === 'OK') {
            return response.data.predictions.map(prediction => prediction.description).filter(value => value);
        } else if (response.data.status === 'ZERO_RESULTS') {
            return [];
        } else {
            throw new Error('Unable to fetch suggestions');
        }
    } catch (err) {
        console.error(err);
        throw err;
    }
}

module.exports.getCaptainsInTheRadius = async (ltd, lng, radius) => {
    if (isDemoMode()) {
        const captains = await demoStore.getActiveCaptains();

        return captains.filter((captain) => {
            const captainLat = captain.location?.ltd;
            const captainLng = captain.location?.lng;

            if (typeof captainLat !== 'number' || typeof captainLng !== 'number') {
                return false;
            }

            return getDistanceInKm(ltd, lng, captainLat, captainLng) <= radius + 20;
        });
    }

    const captains = await captainModel.find({
        status: 'active',
        'location.ltd': { $ne: null },
        'location.lng': { $ne: null }
    });

    return captains.filter((captain) => {
        const captainLat = captain.location?.ltd;
        const captainLng = captain.location?.lng;

        if (typeof captainLat !== 'number' || typeof captainLng !== 'number') {
            return false;
        }

        return getDistanceInKm(ltd, lng, captainLat, captainLng) <= radius;
    });
}
