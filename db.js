require('dotenv').config();

const {Sequelize} = require('sequelize')

const sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    dialectOptions: process.env.DB_SSL === 'true'
        ? {
            ssl: {
                require: true,
                rejectUnauthorized: false
            }
        }
        : {
            ssl: false
        },
    logging: false
});

module.exports = sequelize;

// module.exports = new Sequelize('')

// module.exports = new Sequelize(
//     process.env.DB_NAME,
//     process.env.DB_USER,
//     process.env.DB_PASSWORD,
//     {
//         dialect: 'postgres',
//         host: process.env.DB_HOST,
//         port: process.env.DB_PORT,
//     }
// )

