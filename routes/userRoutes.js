const express = require('express');
const router = express.Router();

router.route('/reg')
.get((req, res) => {
    res.render('register');
})
.post(async(req, res) => {
    console.log(req.body);
const { userid, email, password } = req.body;
if (!userid || !email || !password) {
    return res.status(400).send('필수 값이 입력되지 않았습니다.');
}
let dbConn = require('../config/dbConn');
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
    let sql = `insert into user values('${userid}', password('${password}'), '${email}', now())`;
    let [result] = await dbConn.query(sql);
    console.log('사용자 등록 성공', result);
    return res.render('register_res', { error: false, name: userid });
}
catch (err){
    console.error('쿼리 실행 오류:', err);
    return res.status(400).send('쿼리 실행 오류');
}
});
module.exports = router;