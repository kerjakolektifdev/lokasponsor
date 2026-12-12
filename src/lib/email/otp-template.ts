function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function buildOtpEmail(code: string, name: string) {
  const safeName = escapeHtml(name);
  return `<!doctype html>
<html lang="id">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kode login LokaSponsor</title></head>
  <body style="margin:0;background:#eef2ff;font-family:Arial,Helvetica,sans-serif;color:#17233c;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2ff;">
      <tr><td align="center" style="padding:28px 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;">
          <tr><td style="background:#fbfcff;border:1px solid #dde5ff;border-radius:20px;overflow:hidden;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr><td style="padding:26px 28px 20px;border-bottom:1px solid #edf2f7;">
                <div style="font-size:20px;font-weight:900;letter-spacing:-0.8px;">lokasponsor<span style="color:#2563eb;">.</span></div>
              </td></tr>
              <tr><td style="padding:32px 28px;">
                <div style="font-size:11px;font-weight:800;letter-spacing:1.6px;color:#2563eb;">VERIFIKASI LOGIN</div>
                <h1 style="margin:12px 0 10px;font-size:30px;line-height:36px;letter-spacing:-1.2px;">Kode keamanan kamu.</h1>
                <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#64748b;">Hai ${safeName}, masukkan kode berikut untuk melanjutkan login ke LokaSponsor.</p>
                <div style="padding:20px 12px;background:#17233c;border-radius:14px;text-align:center;">
                  <div style="font-size:38px;line-height:44px;font-weight:900;letter-spacing:11px;color:#ffffff;">${escapeHtml(code)}</div>
                </div>
                <p style="margin:20px 0 0;font-size:12px;line-height:19px;color:#64748b;">Kode berlaku 10 menit. Jangan bagikan kode ini kepada siapa pun, termasuk tim LokaSponsor.</p>
              </td></tr>
            </table>
          </td></tr>
          <tr><td align="center" style="padding:18px 12px;font-size:11px;color:#8791a5;">Lokasponsor · sponsor lokal, deal nyata</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}
