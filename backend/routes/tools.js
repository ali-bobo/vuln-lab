const express = require('express');
const { exec } = require('child_process');
const router = express.Router();

/**
 * ============================================
 * COMMAND INJECTION (命令注入) 漏洞示範
 * ============================================
 * 
 * 【漏洞說明】
 * 此端點接受用戶輸入並直接傳遞給系統 shell 執行。
 * 攻擊者可以使用 shell 特殊字元（如 ; | && ` $()）
 * 來串接額外的系統命令。
 * 
 * 【攻擊範例】
 * Linux:
 *   輸入: 127.0.0.1; cat /etc/passwd
 *   輸入: 127.0.0.1 && whoami
 *   輸入: $(whoami)
 * 
 * Windows:
 *   輸入: 127.0.0.1 & dir
 *   輸入: 127.0.0.1 | type C:\Windows\win.ini
 * 
 * 【修復方式】
 * 1. 白名單驗證：只允許 IP 格式 (正則表達式驗證)
 * 2. 使用安全 API：避免使用 exec()，改用 execFile() 並分離參數
 * 3. 過濾危險字元：移除 ; | & ` $ ( ) 等 shell 特殊字元
 * 
 * 範例 (使用 execFile):
 * const { execFile } = require('child_process');
 * execFile('ping', ['-c', '4', ip], callback);
 */

// POST /api/tools/ping - Ping 測試工具
router.post('/ping', (req, res) => {
    const { host } = req.body;

    if (!host) {
        return res.status(400).json({
            success: false,
            message: 'Host parameter is required'
        });
    }

    // 判斷作業系統來決定 ping 指令格式
    const isWindows = process.platform === 'win32';
    const pingCmd = isWindows
        ? `ping -n 4 ${host}`   // Windows
        : `ping -c 4 ${host}`;  // Linux/Mac

    console.log('[CMDi] Executing command:', pingCmd);

    // ⚠️ 漏洞代碼：直接將用戶輸入傳給 exec()
    // VULNERABLE: Directly passing user input to shell
    exec(pingCmd, { timeout: 10000 }, (error, stdout, stderr) => {
        if (error && !stdout) {
            return res.json({
                success: false,
                message: 'Command execution failed',
                error: stderr || error.message
            });
        }

        res.json({
            success: true,
            command: pingCmd,  // ⚠️ 漏洞：暴露執行的命令
            output: stdout || stderr
        });
    });
});

// POST /api/tools/nslookup - DNS 查詢工具
router.post('/nslookup', (req, res) => {
    const { domain } = req.body;

    if (!domain) {
        return res.status(400).json({
            success: false,
            message: 'Domain parameter is required'
        });
    }

    // ⚠️ 漏洞代碼：同樣存在命令注入風險
    const cmd = `nslookup ${domain}`;

    console.log('[CMDi] Executing command:', cmd);

    exec(cmd, { timeout: 10000 }, (error, stdout, stderr) => {
        res.json({
            success: !error,
            command: cmd,
            output: stdout || stderr || error?.message
        });
    });
});

module.exports = router;
