const userModel = require('../models/user.model');
const userService = require('../services/user.service');
const { validationResult } = require('express-validator');
const blacklistTokenModel = require('../models/blacklistToken.model');
const { isDemoMode } = require('../config/runtime');
const demoStore = require('../store/demo-store');

module.exports.registerUser = async (req, res, next) => {

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { fullname, email, password } = req.body;

    const isUserAlready = isDemoMode()
        ? await demoStore.findUserByEmail(email)
        : await userModel.findOne({ email });

    if (isUserAlready) {
        return res.status(400).json({ message: 'User already exist' });
    }

    const hashedPassword = await userModel.hashPassword(password);

    const user = await userService.createUser({
        firstname: fullname.firstname,
        lastname: fullname.lastname,
        email,
        password: hashedPassword
    });

    const token = isDemoMode()
        ? demoStore.generateAuthToken(user)
        : user.generateAuthToken();

    res.status(201).json({
        token,
        user: isDemoMode() ? demoStore.sanitizeAuthEntity(user) : user
    });


}

module.exports.loginUser = async (req, res, next) => {

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = isDemoMode()
        ? await demoStore.findUserByEmail(email)
        : await userModel.findOne({ email }).select('+password');

    if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = isDemoMode()
        ? await demoStore.comparePassword(password, user.password)
        : await user.comparePassword(password);

    if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = isDemoMode()
        ? demoStore.generateAuthToken(user)
        : user.generateAuthToken();

    res.cookie('token', token);

    res.status(200).json({
        token,
        user: isDemoMode() ? demoStore.sanitizeAuthEntity(user) : user
    });
}

module.exports.getUserProfile = async (req, res, next) => {

    res.status(200).json(req.user);

}

module.exports.logoutUser = async (req, res, next) => {
    res.clearCookie('token');
    const token = req.cookies.token || req.headers.authorization?.split(' ')[ 1 ];

    if (!token) {
        return res.status(400).json({ message: 'Token is required' });
    }

    if (isDemoMode()) {
        await demoStore.addBlacklistedToken(token);
    } else {
        await blacklistTokenModel.create({ token });
    }

    res.status(200).json({ message: 'Logged out' });

}
