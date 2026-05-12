const rideModel = require('../models/ride.model');
const mapService = require('./maps.service');
const crypto = require('crypto');
const { isDemoMode } = require('../config/runtime');
const demoStore = require('../store/demo-store');

async function getFare(pickup, destination) {

    if (!pickup || !destination) {
        throw new Error('Pickup and destination are required');
    }

    const distanceTime = await mapService.getDistanceTime(pickup, destination);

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



    const fare = {
        auto: Math.round(baseFare.auto + ((distanceTime.distance.value / 1000) * perKmRate.auto) + ((distanceTime.duration.value / 60) * perMinuteRate.auto)),
        car: Math.round(baseFare.car + ((distanceTime.distance.value / 1000) * perKmRate.car) + ((distanceTime.duration.value / 60) * perMinuteRate.car)),
        moto: Math.round(baseFare.moto + ((distanceTime.distance.value / 1000) * perKmRate.moto) + ((distanceTime.duration.value / 60) * perMinuteRate.moto))
    };

    return fare;


}

module.exports.getFare = getFare;


function getOtp(num) {
    function generateOtp(num) {
        const otp = crypto.randomInt(Math.pow(10, num - 1), Math.pow(10, num)).toString();
        return otp;
    }
    return generateOtp(num);
}


module.exports.createRide = async ({
    user, pickup, destination, vehicleType
}) => {
    if (!user || !pickup || !destination || !vehicleType) {
        throw new Error('All fields are required');
    }

    const fare = await getFare(pickup, destination);
    const distanceTime = await mapService.getDistanceTime(pickup, destination);
    const otp = getOtp(6);

    const payload = {
        user,
        pickup,
        destination,
        otp,
        fare: fare[ vehicleType ],
        vehicleType,
        distance: distanceTime.distance.value,
        duration: distanceTime.duration.value
    };

    const ride = isDemoMode()
        ? await demoStore.createRideRecord(payload)
        : await rideModel.create({
            user: payload.user,
            pickup: payload.pickup,
            destination: payload.destination,
            otp: payload.otp,
            fare: payload.fare,
            distance: payload.distance,
            duration: payload.duration
        });

    return ride;
}

module.exports.confirmRide = async ({
    rideId, captain
}) => {
    if (!rideId) {
        throw new Error('Ride id is required');
    }

    if (isDemoMode()) {
        const existingRide = await demoStore.findRideById(rideId);

        if (!existingRide || existingRide.status !== 'pending') {
            throw new Error('Ride not found');
        }

        const acceptedRide = await demoStore.updateRide(rideId, {
            status: 'accepted',
            captain: captain._id
        });

        return demoStore.populateRide(acceptedRide);
    }

    const ride = await rideModel.findOneAndUpdate({
        _id: rideId,
        status: 'pending'
    }, {
        status: 'accepted',
        captain: captain._id
    }, {
        new: true
    }).populate('user').populate('captain').select('+otp');

    if (!ride) {
        throw new Error('Ride not found');
    }

    return ride;

}

module.exports.startRide = async ({ rideId, otp, captain }) => {
    if (!rideId || !otp) {
        throw new Error('Ride id and OTP are required');
    }

    const ride = isDemoMode()
        ? await demoStore.findRideById(rideId)
        : await rideModel.findOne({
            _id: rideId
        }).populate('user').populate('captain').select('+otp');

    if (!ride) {
        throw new Error('Ride not found');
    }

    if (ride.status !== 'accepted') {
        throw new Error('Ride not accepted');
    }

    if (ride.otp !== otp) {
        throw new Error('Invalid OTP');
    }

    if (isDemoMode()) {
        const updatedRide = await demoStore.updateRide(rideId, { status: 'ongoing' });
        return demoStore.populateRide(updatedRide);
    }

    await rideModel.findOneAndUpdate({
        _id: rideId
    }, {
        status: 'ongoing'
    });

    return rideModel.findOne({
        _id: rideId
    }).populate('user').populate('captain').select('+otp');
}

module.exports.endRide = async ({ rideId, captain }) => {
    if (!rideId) {
        throw new Error('Ride id is required');
    }

    const ride = isDemoMode()
        ? await demoStore.findRideById(rideId)
        : await rideModel.findOne({
            _id: rideId,
            captain: captain._id
        }).populate('user').populate('captain').select('+otp');

    if (!ride) {
        throw new Error('Ride not found');
    }

    if (ride.captain && String(ride.captain._id || ride.captain) !== String(captain._id)) {
        throw new Error('Ride not found');
    }

    if (ride.status !== 'ongoing') {
        throw new Error('Ride not ongoing');
    }

    if (isDemoMode()) {
        const updatedRide = await demoStore.updateRide(rideId, { status: 'completed' });
        return demoStore.populateRide(updatedRide);
    }

    await rideModel.findOneAndUpdate({
        _id: rideId
    }, {
        status: 'completed'
    });

    return rideModel.findOne({
        _id: rideId
    }).populate('user').populate('captain').select('+otp');
}

