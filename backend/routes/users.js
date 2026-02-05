const express = require('express');
const router = express.Router();

/**
 * ============================================
 * IDOR (Insecure Direct Object Reference) 漏洞示範
 * ============================================
 * 
 * 【漏洞說明】
 * 此端點允許透過 URL 中的 ID 參數直接存取用戶資料，
 * 但沒有驗證請求者是否有權存取該資源。
 * 攻擊者只需要遍歷 ID 就能取得所有用戶的敏感資料。
 * 
 * 【攻擊範例】
 * 原本請求: GET /api/users/1  (取得自己的資料)
 * 攻擊請求: GET /api/users/2  (取得其他用戶的資料)
 * 
 * 使用 Burp Suite 或 curl 遍歷：
 * for i in {1..100}; do curl http://localhost:8080/api/users/$i; done
 * 
 * 【修復方式】
 * 1. 驗證 Session：確認請求者已登入
 * 2. 權限檢查：確認請求者有權存取該資源
 * 3. 使用 UUID：用隨機 UUID 取代連續數字 ID
 * 
 * 範例 (權限檢查):
 * if (req.session.userId !== parseInt(id)) {
 *   return res.status(403).json({ error: 'Access denied' });
 * }
 */

// GET /api/users - 列出所有用戶 (資訊洩漏)
router.get('/', async (req, res) => {
    try {
        const db = req.app.locals.db;

        // ⚠️ 漏洞代碼：列出所有用戶，包含敏感欄位
        // VULNERABLE: Exposing user list without authentication
        const [rows] = await db.query(
            'SELECT id, username, email, role FROM users'
        );

        res.json({ success: true, users: rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// GET /api/users/:id - 取得特定用戶資料
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const db = req.app.locals.db;

        // ⚠️ 漏洞代碼：沒有任何授權檢查，直接根據 ID 返回資料
        // VULNERABLE: No authorization check - anyone can access any user's data
        const [rows] = await db.query(
            'SELECT id, username, email, role, secret_note, created_at FROM users WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        console.log('[IDOR] Accessed user data for ID:', id);

        // ⚠️ 漏洞：返回敏感資料 secret_note
        res.json({ success: true, user: rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// PUT /api/users/:id - 更新用戶資料
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { email, secret_note } = req.body;
        const db = req.app.locals.db;

        // ⚠️ 漏洞代碼：允許修改任意用戶資料
        // VULNERABLE: No authorization - can modify any user's data
        await db.execute(
            'UPDATE users SET email = ?, secret_note = ? WHERE id = ?',
            [email, secret_note, id]
        );

        console.log('[IDOR] Modified user data for ID:', id);

        res.json({
            success: true,
            message: 'User updated successfully'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
