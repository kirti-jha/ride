const mongoose = require('mongoose');
const { enableDemoMode, setDbConnected } = require('../config/runtime');


function connectToDb() {
    if (!process.env.DB_CONNECT) {
        enableDemoMode('DB_CONNECT is missing');
        return;
    }

    mongoose.connect(process.env.DB_CONNECT).then(() => {
        setDbConnected(true);
        console.log('Connected to DB');
    }).catch((err) => {
        setDbConnected(false);
        enableDemoMode('MongoDB is unavailable');
        console.log(err.message);
    });
}


module.exports = connectToDb;
