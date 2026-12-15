require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const session = require('express-session');
const dbConn = require('./db/dbConnect');
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

app.use((req, res, next) => {
    res.locals.loginId = req.session.userid;
    res.locals.loginName = req.session.name;
    next();
});

app.get('/', (req, res) => {
    if (!req.session.userid) return res.redirect('/users/login');
    return res.redirect('/board/list');
});

app.use('/users', require('./routes/userRoutes'));
app.use('/board', require('./routes/boardRoutes'));

async function createVoteTable() {
    try {
        let sql = `create table if not exists board_vote (
            board_idx int not null,
            userid varchar(100) not null,
            vote tinyint not null,
            primary key (board_idx, userid)
        )`;
        await dbConn.query(sql);
    } catch (err) {
        console.error('추천 테이블 생성 오류:', err);
    }
}

createVoteTable();

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port:${PORT}`);
});
