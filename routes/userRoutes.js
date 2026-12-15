const express = require('express');
const router = express.Router();
const dbConn = require('../db/dbConnect');

router.route('/reg')
.get((req, res) => {
    res.render('register');
})
.post(async(req, res) => {
    const { userid, password, name, email } = req.body;
    if (!userid || !password || !name || !email) {
        return res.status(400).send('필수 값이 입력되지 않았습니다.');
    }
    try {
        let sql = `select * from user where userid = ?`;
        let [rows] = await dbConn.query(sql, [userid]);
        if (rows.length > 0) {
            return res.render('register_res', { error: true, msg: '이미 사용중인 아이디 입니다.' });
        }
        sql = `insert into user values(?, password(?), ?, ?, now())`;
        let [result] = await dbConn.query(sql, [userid, password, name, email]);
        console.log('사용자 등록 성공', result);
        return res.render('register_res', { error: false, name: name });
    } catch (err) {
        console.error('회원가입 오류:', err);
        return res.render('register_res', { error: true, msg: '회원가입 중 오류가 발생했습니다.' });
    }
});

router.route('/login')
.get((req, res) => {
    if (req.session.userid) return res.redirect('/board/list');
    res.render('login');
})
.post(async(req, res) => {
    const { userid, password } = req.body;
    if (!userid || !password) {
        return res.status(400).send('필수 값이 입력되지 않았습니다.');
    }
    try {
        let sql = `select * from user where userid = ? and password = password(?)`;
        let [rows] = await dbConn.query(sql, [userid, password]);
        if (rows.length == 0) {
            return res.render('login_res', { msg: '아이디 또는 비밀번호가 잘못되었습니다.' });
        }
        req.session.userid = rows[0].userid;
        req.session.name = rows[0].name;
        return res.redirect('/board/list');
    } catch (err) {
        console.error('로그인 오류:', err);
        return res.render('login_res', { msg: '로그인 중 오류가 발생했습니다.' });
    }
});

router.route('/logout')
.get((req, res) => {
    req.session.destroy(() => {
        res.redirect('/users/login');
    });
});


module.exports = router;
