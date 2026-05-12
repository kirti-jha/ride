const captainModel = require('../models/captain.model');
const captainService = require('../services/captain.service');
const blacklistTokenModel = require('../models/blacklistToken.model');
const { validationResult } = require('express-validator');
const { isDemoMode } = require('../config/runtime');
const demoStore = require('../store/demo-store');


module.exports.registerCaptain = async (req, res, next) => {

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { fullname, email, password, vehicle } = req.body;

    const isCaptainAlreadyExist = isDemoMode()
        ? await demoStore.findCaptainByEmail(email)
        : await captainModel.findOne({ email });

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

    const token = isDemoMode()
        ? demoStore.generateAuthToken(captain)
        : captain.generateAuthToken();

    res.status(201).json({
        token,
        captain: isDemoMode() ? demoStore.sanitizeAuthEntity(captain) : captain
    });

}

module.exports.loginCaptain = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const captain = isDemoMode()
        ? await demoStore.findCaptainByEmail(email)
        : await captainModel.findOne({ email }).select('+password');

    if (!captain) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = isDemoMode()
        ? await demoStore.comparePassword(password, captain.password)
        : await captain.comparePassword(password);

    if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = isDemoMode()
        ? demoStore.generateAuthToken(captain)
        : captain.generateAuthToken();

    res.cookie('token', token);

    res.status(200).json({
        token,
        captain: isDemoMode() ? demoStore.sanitizeAuthEntity(captain) : captain
    });
}

module.exports.getCaptainProfile = async (req, res, next) => {
    res.status(200).json({ captain: req.captain });
}

module.exports.logoutCaptain = async (req, res, next) => {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[ 1 ];

    if (!token) {
        return res.status(400).json({ message: 'Token is required' });
    }

    if (isDemoMode()) {
        await demoStore.addBlacklistedToken(token);
    } else {
        await blacklistTokenModel.create({ token });
    }

    res.clearCookie('token');

    res.status(200).json({ message: 'Logout successfully' });
}
