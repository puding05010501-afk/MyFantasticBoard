require('dotenv').config();

const mysql = require('mysql2/promise');
const dbConfig = {
    host: process.env.DBHOST,
    user: process.env.DBUSER,
    password: process.env.DBPASSWORD,
    database: process.env.DATABASE,
    connectionlimit: 5,
    dateStrings: true
};

const connPool = mysql.createPool(dbConfig);

module.exports = connPool;