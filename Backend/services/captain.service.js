const captainModel = require('../models/captain.model');
const { isDemoMode } = require('../config/runtime');
const demoStore = require('../store/demo-store');


module.exports.createCaptain = async ({
    firstname, lastname, email, password, color, plate, capacity, vehicleType
}) => {
    if (!firstname || !email || !password || !color || !plate || !capacity || !vehicleType) {
        throw new Error('All fields are required');
    }
    const payload = {
        fullname: {
            firstname,
            lastname
        },
        email,
        password,
        vehicle: {
            color,
            plate,
            capacity,
            vehicleType
        }
    };

    const captain = isDemoMode()
        ? await demoStore.createCaptain(payload)
        : await captainModel.create(payload);

    return captain;
}
