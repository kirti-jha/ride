const userModel = require('../models/user.model');
const { isDemoMode } = require('../config/runtime');
const demoStore = require('../store/demo-store');


module.exports.createUser = async ({
    firstname, lastname, email, password
}) => {
    if (!firstname || !email || !password) {
        throw new Error('All fields are required');
    }
    const payload = {
        fullname: {
            firstname,
            lastname
        },
        email,
        password
    };

    const user = isDemoMode()
        ? await demoStore.createUser(payload)
        : await userModel.create(payload);

    return user;
}
