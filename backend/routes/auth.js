const express = require('express');
const router = express.Router();

/**
 * ============================================
 * SQL INJECTION 漏洞示範
 * ============================================
 * 
 * 【漏洞說明】
 * 此端點使用字串拼接來建構 SQL 查詢，導致攻擊者可以
 * 透過特殊輸入來操控 SQL 語句的邏輯。
 * 
 * 【攻擊範例】
 * 用戶名輸入: ' OR '1'='1' --
 * 密碼輸入: anything
 * 
 * 這會讓 SQL 變成:
 * SELECT * FROM users WHERE username='' OR '1'='1' --' AND password='anything'
 * 
 * 【修復方式】
 * 使用參數化查詢 (Prepared Statements):
 * const [rows] = await db.execute(
 *   'SELECT * FROM users WHERE username = ? AND password = ?',
 *   [username, password]
 * );
 */

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const db = req.app.locals.db;

        // ⚠️ 漏洞代碼：直接拼接用戶輸入到 SQL 查詢中
        // VULNERABLE: String concatenation in SQL query
        const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;

        console.log('[SQLi] Executing query:', query); // Debug log

        const [rows] = await db.query(query);

        if (rows.length > 0) {
            const user = rows[0];
            res.json({
                success: true,
                message: 'Login successful!',
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role
                }
            });
        } else {
            res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }
    } catch (error) {
        console.error('[SQLi] Error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message  // ⚠️ 漏洞：暴露詳細錯誤訊息
        });
    }
});

// GET /api/auth/search - 另一個 SQLi 範例
router.get('/search', async (req, res) => {
    try {
        const { keyword } = req.query;
        const db = req.app.locals.db;

        // ⚠️ 漏洞代碼：LIKE 查詢也存在注入風險
        const query = `SELECT id, username, email FROM users WHERE username LIKE '%${keyword}%'`;

        console.log('[SQLi] Search query:', query);

        const [rows] = await db.query(query);
        res.json({ success: true, users: rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
