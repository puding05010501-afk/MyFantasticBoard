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

router.route('/list/{*page}')
.get(async(req, res) => {
    let page = req.params.page || 0;
    let dbConn = require('../db/dbConnect');
    let totalCount = 0;
    let pageCount = 5;
    let totalPage = 0;
    let offset = 0;
    try{
        let sql = `select count(*) as cnt from board`;
        let [result] = await dbConn.query(sql);
        totalCount = result[0].cnt;
        totalPage = Math.ceil(totalCount / pageCount);
        if (page < 0) page = 0;
        if (page >= totalPage) page = totalPage - 1;
        offset = page * pageCount;
    }
    catch(err){
        console.error('전체 글 개수 조회 오류:', err);
        return res.status(400).send('전체 글 개수 조회 오류입니다.');
    }

    try{
        let sql = `select * from board order by idx desc limit ${offset}, ${pageCount}`;
        let [rows] = await dbConn.query(sql);
        return res.render('list', { rows: rows , page: page, totalPage: totalPage }); 
    } catch(err){
        console.error('게시글 목록 조회 오류:', err);
        return res.status(400).send('게시글 목록 조회 오류입니다.');
    }
});

module.exports = router;