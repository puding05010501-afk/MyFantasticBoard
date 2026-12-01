const express = require('express');
const router = express.Router();

router.route('/reg')
.get((req, res) => {
    res.render('register');
})
.post(async(req, res) => {
const { userid, password, name, email } = req.body;
if (!userid || !password || !name || !email) {
    return res.status(400).send('필수 값이 입력되지 않았습니다.');
}
let dbConn = require('../db/dbConnect');
try {
    let sql = `select * from user where userid = '${userid}'`;
    let [rows] = await dbConn.query(sql);
    if (rows.length > 0) {
        console.error('중복 아이디');
        return res.render('register_res', { error: true, msg: '이미 사용중인 아이디 입니다.' });
    }
} catch (error) {
    console.error('select 쿼리 실행 오류 발생:', error);
    return res.status(500).send('쿼리 실행 오류');
}

try{
    let sql = `insert into user values('${userid}', password('${password}'), '${name}', '${email}', now())`;
    let [result] = await dbConn.query(sql);
    console.log('사용자 등록 성공', result);
    return res.render('register_res', { error: false, name: name });
}
catch (err){
    console.error('쿼리 실행 오류:', err);
    return res.status(400).send('쿼리 실행 오류');
}
});
router.route('/login')
.get((req, res) => {
    res.render('login');
})
.post(async(req, res) => {
const { userid, password } = req.body;
if (!userid || !password) {
    return res.status(400).send('필수 값이 입력되지 않았습니다.');
}
let dbConn = require('../db/dbConnect');
try {
    let sql = `select * from user where userid = '${userid}' and password = password('${password}')`;
    let [rows] = await dbConn.query(sql);
    if (rows.length == 0) {
        console.error('로그인 실패');
        return res.render('login_res', { error: true, msg: '아이디 또는 비밀번호가 잘못되었습니다.' });
    }
    let name = rows[0].name;
    req.session.userid = userid;
    req.session.name = name;
    return res.render('login_res', { error: false, name: name });
} catch (error) {
    console.error('select 쿼리 실행 오류 발생:', error);
    return res.status(500).send('쿼리 실행 오류');
}
});

router.route('/info')
.get((req, res) => {
    const userid = req.session.userid;
    const name = req.session.name;
    if ( !userid || !name) {
        return res.status(401).send('정보 확인이 안됩니다.');
    }
    return res.status(200).send(`사용자 정보: ${userid}, ${name}`);
});

module.exports = router;