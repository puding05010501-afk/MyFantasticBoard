const express = require('express');
const router = express.Router();

router.route('/write')
.get((req, res) => {
    res.render('write');
})
.post(async(req, res) => {
    const { userid, title, content } = req.body;
      if (!userid || !title || !content) {
    return res.status(400).send('필수 값이 입력되지 않았습니다.');
    }
    let dbConn = require('../db/dbConnect');
    try {
    let sql = `insert into board values(NULL, '${userid}', '${title}', '${content}',0,now(),'')`;
    let [result] = await dbConn.query(sql);
    console.log('글쓰기 성공', result);
        return res.render('write_res', { error: false });
    } catch (err) {
    console.error('쿼리 실행 오류:', err);
    return res.render('write_res', { error: true, msg: '글쓰기 오류입니다.' });
    }
});

module.exports = router;