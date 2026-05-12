const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function createId(prefix) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
}

function sanitizeAuthEntity(entity) {
    if (!entity) {
        return null;
    }

    const cloned = deepClone(entity);
    delete cloned.password;
    return cloned;
}

function signToken(id) {
    return jwt.sign({ _id: id }, process.env.JWT_SECRET || 'demo-secret', { expiresIn: '24h' });
}

const store = {
    blacklist: new Set(),
    users: [],
    captains: [],
    rides: []
};

const demoUserPassword = bcrypt.hashSync('password123', 10);
const demoCaptainPassword = bcrypt.hashSync('password123', 10);

store.users.push({
    _id: createId('user'),
    fullname: {
        firstname: 'Demo',
        lastname: 'Rider'
    },
    email: 'demo.user@chalo.app',
    password: demoUserPassword,
    socketId: null
});

store.captains.push({
    _id: createId('captain'),
    fullname: {
        firstname: 'Demo',
        lastname: 'Captain'
    },
    email: 'demo.captain@chalo.app',
    password: demoCaptainPassword,
    socketId: null,
    status: 'inactive',
    vehicle: {
        color: 'Black',
        plate: 'DL01AB1234',
        capacity: 4,
        vehicleType: 'car'
    },
    location: {
        ltd: 28.6139,
        lng: 77.209
    }
});

function generateAuthToken(entity) {
    return signToken(entity._id);
}

async function comparePassword(plainText, hashed) {
    return bcrypt.compare(plainText, hashed);
}

async function createUser({ fullname, email, password }) {
    const user = {
        _id: createId('user'),
        fullname,
        email,
        password,
        socketId: null
    };

    store.users.push(user);
    return deepClone(user);
}

async function createCaptain({ fullname, email, password, vehicle }) {
    const captain = {
        _id: createId('captain'),
        fullname,
        email,
        password,
        socketId: null,
        status: 'inactive',
        vehicle,
        location: {
            ltd: 28.6139,
            lng: 77.209
        }
    };

    store.captains.push(captain);
    return deepClone(captain);
}

async function findUserByEmail(email) {
    return deepClone(store.users.find((user) => user.email === email) || null);
}

async function findCaptainByEmail(email) {
    return deepClone(store.captains.find((captain) => captain.email === email) || null);
}

async function findUserById(id) {
    return deepClone(store.users.find((user) => user._id === id) || null);
}

async function findCaptainById(id) {
    return deepClone(store.captains.find((captain) => captain._id === id) || null);
}

async function updateUser(id, patch) {
    const index = store.users.findIndex((user) => user._id === id);
    if (index === -1) {
        return null;
    }

    store.users[index] = {
        ...store.users[index],
        ...patch
    };

    return deepClone(store.users[index]);
}

async function updateCaptain(id, patch) {
    const index = store.captains.findIndex((captain) => captain._id === id);
    if (index === -1) {
        return null;
    }

    const current = store.captains[index];
    const next = {
        ...current,
        ...patch
    };

    if (patch.location) {
        next.location = {
            ...current.location,
            ...patch.location
        };
    }

    if (patch.vehicle) {
        next.vehicle = {
            ...current.vehicle,
            ...patch.vehicle
        };
    }

    store.captains[index] = next;
    return deepClone(next);
}

async function addBlacklistedToken(token) {
    store.blacklist.add(token);
}

async function isBlacklisted(token) {
    return store.blacklist.has(token);
}

function createRideRecord({ user, pickup, destination, fare, otp, vehicleType, distance, duration }) {
    const ride = {
        _id: createId('ride'),
        user,
        captain: null,
        pickup,
        destination,
        fare,
        otp,
        status: 'pending',
        duration,
        distance,
        vehicleType
    };

    store.rides.push(ride);
    return deepClone(ride);
}

async function findRideById(id) {
    return deepClone(store.rides.find((ride) => ride._id === id) || null);
}

async function updateRide(id, patch) {
    const index = store.rides.findIndex((ride) => ride._id === id);
    if (index === -1) {
        return null;
    }

    store.rides[index] = {
        ...store.rides[index],
        ...patch
    };

    return deepClone(store.rides[index]);
}

async function populateRide(ride) {
    if (!ride) {
        return null;
    }

    const user = await findUserById(typeof ride.user === 'string' ? ride.user : ride.user?._id);
    const captainId = typeof ride.captain === 'string' ? ride.captain : ride.captain?._id;
    const captain = captainId ? await findCaptainById(captainId) : null;

    return {
        ...deepClone(ride),
        user: sanitizeAuthEntity(user),
        captain: sanitizeAuthEntity(captain)
    };
}

async function getActiveCaptains() {
    return deepClone(store.captains.filter((captain) => captain.status === 'active'));
}

module.exports = {
    addBlacklistedToken,
    comparePassword,
    createCaptain,
    createRideRecord,
    createUser,
    findCaptainByEmail,
    findCaptainById,
    findRideById,
    findUserByEmail,
    findUserById,
    generateAuthToken,
    getActiveCaptains,
    isBlacklisted,
    populateRide,
    sanitizeAuthEntity,
    updateCaptain,
    updateRide,
    updateUser
};
