const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

/**
 * ============================================
 * UNRESTRICTED FILE UPLOAD (任意檔案上傳) 漏洞示範
 * ============================================
 * 
 * 【漏洞說明】
 * 此端點接受任何類型的檔案上傳，沒有進行：
 * - 檔案類型驗證
 * - 檔案大小限制
 * - 檔案名稱清理
 * - 內容類型檢查
 * 
 * 攻擊者可以上傳 Web Shell 或惡意腳本。
 * 
 * 【攻擊範例】
 * 1. 上傳 PHP Web Shell (如 <?php system($_GET['cmd']); ?>)
 * 2. 上傳 HTML 檔案包含惡意 JavaScript (Stored XSS)
 * 3. 上傳超大檔案造成 DoS
 * 
 * 【修復方式】
 * 1. 白名單驗證：只接受特定副檔名 (jpg, png, gif, pdf)
 * 2. MIME 類型檢查：驗證 Content-Type 和 Magic Bytes
 * 3. 重新命名：使用隨機檔名，避免路徑穿越
 * 4. 隔離儲存：檔案存放在 web root 之外
 * 5. 大小限制：設定合理的檔案大小上限
 * 
 * 範例 (安全配置):
 * const upload = multer({
 *   limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
 *   fileFilter: (req, file, cb) => {
 *     const allowed = ['image/jpeg', 'image/png', 'image/gif'];
 *     cb(null, allowed.includes(file.mimetype));
 *   }
 * });
 */

// 確保上傳目錄存在
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// ⚠️ 漏洞配置：沒有任何限制的 multer 設定
// VULNERABLE: No file type validation, no size limit
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // ⚠️ 漏洞：保留原始檔名，可能導致覆蓋或路徑穿越
        // VULNERABLE: Keeping original filename
        cb(null, file.originalname);
    }
});

const upload = multer({
    storage: storage
    // ⚠️ 漏洞：沒有 fileFilter，沒有 limits
});

// POST /api/upload - 上傳檔案
router.post('/', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'No file uploaded'
        });
    }

    console.log('[Upload] File uploaded:', req.file);

    // ⚠️ 漏洞：返回可直接存取的檔案路徑
    const fileUrl = `/uploads/${req.file.filename}`;

    res.json({
        success: true,
        message: 'File uploaded successfully!',
        file: {
            originalName: req.file.originalname,
            filename: req.file.filename,
            size: req.file.size,
            mimetype: req.file.mimetype,
            url: fileUrl  // ⚠️ 直接可存取 URL
        }
    });
});

// GET /api/upload/list - 列出所有上傳的檔案
router.get('/list', (req, res) => {
    try {
        const files = fs.readdirSync(uploadDir);

        // ⚠️ 漏洞：暴露所有上傳檔案的資訊
        const fileList = files.map(filename => {
            const filePath = path.join(uploadDir, filename);
            const stats = fs.statSync(filePath);
            return {
                filename,
                size: stats.size,
                uploaded: stats.mtime,
                url: `/uploads/${filename}`
            };
        });

        res.json({ success: true, files: fileList });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
