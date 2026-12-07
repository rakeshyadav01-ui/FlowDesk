const { createClient }  = require('redis');
const redisClient = createClient({
    username: 'default',
    password: process.env.REDIS_PASS,
    socket: {
        host: 'neostrong-note-marble-92054.db.redis.io',
        port: 16728
    }
});

module.exports = redisClient;