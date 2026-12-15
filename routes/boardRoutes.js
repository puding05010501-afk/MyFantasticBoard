const express = require('express');
const router = express.Router();
const dbConn = require('../db/dbConnect');

router.use((req, res, next) => {
    if (!req.session.userid) return res.redirect('/users/login');
    next();
});

function makeUrl(path, page, keyword) {
    let url = `${path}?page=${page}`;
    if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
    return url;
}

function makeListUrl(page, keyword) {
    let url = `/board/list/${page}`;
    if (keyword) url += `?keyword=${encodeURIComponent(keyword)}`;
    return url;
}

router.use((req, res, next) => {
    res.locals.makeUrl = makeUrl;
    res.locals.makeListUrl = makeListUrl;
    res.locals.page = parseInt(req.query.page) || 0;
    res.locals.keyword = req.query.keyword || '';
    next();
});

router.route('/write')
.get((req, res) => {
    res.render('write');
})
.post(async(req, res) => {
    const userid = req.session.userid;
    const { title, content } = req.body;
    if (!title || !content) {
        return res.status(400).send('필수 값이 입력되지 않았습니다.');
    }
    try {
        let sql = `insert into board values(NULL, ?, ?, ?, 0, now(), '')`;
        let [result] = await dbConn.query(sql, [userid, title, content]);
        console.log('글쓰기 성공', result);
        return res.redirect('/board/list');
    } catch (err) {
        console.error('글쓰기 오류:', err);
        return res.render('write_res', { msg: '글쓰기 오류입니다.' });
    }
});

router.route('/list{/:page}')
.get(async(req, res) => {
    let page = parseInt(req.params.page) || 0;
    let keyword = res.locals.keyword;
    let search = `%${keyword}%`;
    let pageCount = 5;
    try {
        let sql = `select count(*) as cnt from board where title like ?`;
        let [result] = await dbConn.query(sql, [search]);
        let totalCount = result[0].cnt;
        let totalPage = Math.ceil(totalCount / pageCount);
        if (page >= totalPage) page = totalPage - 1;
        if (page < 0) page = 0;
        let offset = page * pageCount;

        sql = `select idx, userid, title, reg_date, hit,
            (select count(*) from board_vote where board_idx = board.idx and vote = 1) as good,
            (select count(*) from board_vote where board_idx = board.idx and vote = -1) as bad
            from board where title like ? order by idx desc limit ?, ?`;
        let [rows] = await dbConn.query(sql, [search, offset, pageCount]);
        return res.render('list', { rows, page, totalPage, totalCount });
    } catch (err) {
        console.error('게시글 목록 조회 오류:', err);
        return res.status(400).send('게시글 목록 조회 오류입니다.');
    }
});

router.route('/view/:idx')
.get(async(req, res) => {
    const idx = req.params.idx;
    const userid = req.session.userid;
    try {
        let [rows] = await dbConn.query(`select * from board where idx = ?`, [idx]);
        if (rows.length == 0) return res.status(404).send('게시글이 존재하지 않습니다.');
        let row = rows[0];

        if (row.userid != userid && req.session.votedIdx != idx) {
            await dbConn.query(`update board set hit = hit + 1 where idx = ?`, [idx]);
            row.hit = row.hit + 1;
        }
        req.session.votedIdx = null;

        let [votes] = await dbConn.query(`select userid, vote from board_vote where board_idx = ?`, [idx]);
        let good = votes.filter(v => v.vote == 1).length;
        let bad = votes.filter(v => v.vote == -1).length;
        let mine = votes.find(v => v.userid == userid);
        let myVote = mine ? mine.vote : 0;
        return res.render('view', { row, good, bad, myVote });
    } catch (err) {
        console.error('게시글 조회 오류:', err);
        return res.status(400).send('게시글 조회 오류입니다.');
    }
});

router.route('/vote/:idx')
.post(async(req, res) => {
    const idx = req.params.idx;
    const userid = req.session.userid;
    const vote = Number(req.body.vote);
    if (vote != 1 && vote != -1) return res.status(400).send('잘못된 요청입니다.');
    try {
        let [board] = await dbConn.query(`select idx from board where idx = ?`, [idx]);
        if (board.length == 0) return res.status(404).send('게시글이 존재하지 않습니다.');

        let [rows] = await dbConn.query(`select vote from board_vote where board_idx = ? and userid = ?`, [idx, userid]);
        if (rows.length > 0 && rows[0].vote == vote) {
            await dbConn.query(`delete from board_vote where board_idx = ? and userid = ?`, [idx, userid]);
        } else {
            await dbConn.query(`replace into board_vote values(?, ?, ?)`, [idx, userid, vote]);
        }
        req.session.votedIdx = idx;
        return res.redirect(makeUrl(`/board/view/${idx}`, res.locals.page, res.locals.keyword));
    } catch (err) {
        console.error('추천 오류:', err);
        return res.status(400).send('추천 처리 오류입니다.');
    }
});

router.route('/edit/:idx')
.get(async(req, res) => {
    const idx = req.params.idx;
    try {
        let [rows] = await dbConn.query(`select * from board where idx = ?`, [idx]);
        if (rows.length == 0) return res.status(404).send('게시글이 존재하지 않습니다.');
        if (rows[0].userid != req.session.userid) {
            return res.status(403).render('edit_res', { msg: '작성자만 수정할 수 있습니다.' });
        }
        return res.render('edit', { row: rows[0] });
    } catch (err) {
        console.error('게시글 조회 오류:', err);
        return res.status(400).send('게시글 조회 오류입니다.');
    }
})
.post(async(req, res) => {
    const idx = req.params.idx;
    const { title, content } = req.body;
    if (!title || !content) {
        return res.status(400).send('필수 값이 입력되지 않았습니다.');
    }
    try {
        let sql = `update board set title = ?, content = ? where idx = ? and userid = ?`;
        let [result] = await dbConn.query(sql, [title, content, idx, req.session.userid]);
        if (result.affectedRows == 0) {
            return res.status(403).render('edit_res', { msg: '작성자만 수정할 수 있습니다.' });
        }
        console.log('게시글 수정 성공', result);
        return res.redirect(makeListUrl(res.locals.page, res.locals.keyword));
    } catch (err) {
        console.error('게시글 수정 오류:', err);
        return res.render('edit_res', { msg: '게시글 수정 오류입니다.' });
    }
});

router.route('/del/:idx')
.get(async(req, res) => {
    const idx = req.params.idx;
    try {
        let [rows] = await dbConn.query(`select userid, title from board where idx = ?`, [idx]);
        if (rows.length == 0) return res.status(404).send('게시글이 존재하지 않습니다.');
        if (rows[0].userid != req.session.userid) {
            return res.status(403).render('del_res', { msg: '작성자만 삭제할 수 있습니다.' });
        }
        return res.render('del', { title: rows[0].title });
    } catch (err) {
        console.error('게시글 조회 오류:', err);
        return res.status(400).send('게시글 조회 오류입니다.');
    }
})
.post(async(req, res) => {
    const idx = req.params.idx;
    try {
        let sql = `delete from board where idx = ? and userid = ?`;
        let [result] = await dbConn.query(sql, [idx, req.session.userid]);
        if (result.affectedRows == 0) {
            return res.status(403).render('del_res', { msg: '작성자만 삭제할 수 있습니다.' });
        }
        await dbConn.query(`delete from board_vote where board_idx = ?`, [idx]);
        console.log('게시글 삭제 성공', result);
        return res.redirect(makeListUrl(res.locals.page, res.locals.keyword));
    } catch (err) {
        console.error('게시글 삭제 오류:', err);
        return res.render('del_res', { msg: '게시글 삭제 오류입니다.' });
    }
});

module.exports = router;
