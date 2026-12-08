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

router.route('/list{/:page}')
.get(async(req, res) => {
    let page = parseInt(req.params.page) || 0;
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
        if (page >= totalPage) page = totalPage - 1;
        if (page < 0) page = 0;
        offset = page * pageCount;
    }
    catch(err){
        console.error('전체 글 개수 조회 오류:', err);
        return res.status(400).send('전체 글 개수 조회 오류입니다.');
    }

    try{
        //let sql = `select * from board order by idx desc limit ${offset}, ${pageCount}`;
        let sql = `select idx, userid, title, reg_date, hit from board order by idx desc limit ${offset}, ${pageCount}`;
        let [rows] = await dbConn.query(sql);
        return res.render('list', { rows: rows , page: page, totalPage: totalPage }); 
    } catch(err){
        console.error('게시글 목록 조회 오류:', err);
        return res.status(400).send('게시글 목록 조회 오류입니다.');
    }
});

router.route('/view/:idx')
.get(async(req, res) => {
    let idx = req.params.idx;
    let dbConn = require('../db/dbConnect');

    function nl2br(str) {
        if( typeof str != 'string' )
            return str;
        return str.replace(/\n/g, '<br>');
    }
    try{
        let sql = `select * from board where idx = ${idx}`;
        let [rows] = await dbConn.query(sql);
        if (rows.length == 0) return res.status(404).send('게시글이 존재하지 않습니다.');
        await dbConn.query(`update board set hit = hit + 1 where idx = ${idx}`);
        rows[0].hit = rows[0].hit + 1;
        rows[0].content = nl2br(rows[0].content);
        return res.render('view', { row: rows[0] });
    } catch(err){
        console.error('게시글 조회 오류:', err);
        return res.status(400).send('게시글 조회 오류입니다.');
    }
});

router.route('/edit/:idx')
.get(async(req, res) => {
    let idx = req.params.idx;
    let dbConn = require('../db/dbConnect');
    try{
        let sql = `select * from board where idx = ${idx}`;
        let [rows] = await dbConn.query(sql);
        if (rows.length == 0) return res.status(404).send('게시글이 존재하지 않습니다.');
        return res.render('edit', { row: rows[0] });
    } catch(err){
        console.error('게시글 조회 오류:', err);
        return res.status(400).send('게시글 조회 오류입니다.');
    }
})
.post(async(req, res) => {
    let idx = req.params.idx;
    let { userid, title, content } = req.body;
    if (!userid || !title || !content) {
        return res.status(400).send('필수 값이 입력되지 않았습니다.');
    }
    let dbConn = require('../db/dbConnect');
    try{
        let sql = `update board set title='${title}', content='${content}' where idx=${idx}`;
        let [result] = await dbConn.query(sql);
        console.log('게시글 수정 성공', result);
        return res.render('edit_res', { error: false });
    } catch(err){
        console.error('게시글 수정 오류:', err);
        return res.render('edit_res', { error: true, msg: '게시글 수정 오류입니다.' });
    }
});

router.route('/delete/:idx')
.get(async(req, res) => {
    let idx = req.params.idx;
    let dbConn = require('../db/dbConnect');
    try{
        let sql = `delete from board where idx = ${idx}`;
        let [result] = await dbConn.query(sql);
        console.log('게시글 삭제 성공', result);
        return res.redirect('/board/list');
    } catch(err){
        console.error('게시글 삭제 오류:', err);
        return res.status(400).send('게시글 삭제 오류입니다.');
    }
});

router.route('/del/:dix')
.get((reg, res) => {
    let idx = req.params.idx;
    return res.render('del', { idx: idx });
})
.post(async(req, res) => {
    let idx = req.params.idx;
    let dbConn = require('../db/dbConnect');
    try{
        let sql = `delete from board where idx = ${idx}`;
        let [result] = await dbConn.query(sql);
        console.log('게시글 삭제 성공', result);
        return res.render('del_res', { error: false });
    } catch(err){
        console.error('게시글 삭제 오류:', err);
        return res.render('del_res', { error: true, msg: '게시글 삭제 오류입니다.' });
    }
});

module.exports = router;