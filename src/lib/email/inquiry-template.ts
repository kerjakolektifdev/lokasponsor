function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function buildInquiryEmail(data: {
  name: string;
  email: string;
  category: string;
  message: string;
}) {
  const name = escapeHtml(data.name);
  const email = escapeHtml(data.email);
  const category = escapeHtml(data.category);
  const message = escapeHtml(data.message).replace(/\n/g, '<br>');

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Inquiry baru - LokaSponsor</title>
  </head>
  <body style="margin:0;padding:0;background:#eef2ff;font-family:Arial,Helvetica,sans-serif;color:#17233c;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2ff;">
      <tr>
        <td align="center" style="padding:28px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;">
            <tr>
              <td style="background:#fbfcff;border:1px solid #dde5ff;border-radius:20px;overflow:hidden;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="height:96px;background:#dbeafe;overflow:hidden;position:relative;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="padding:26px 28px 20px;">
                            <div style="font-size:20px;font-weight:900;letter-spacing:-0.8px;color:#17233c;">
                              lokasponsor<span style="color:#2563eb;">.</span>
                            </div>
                          </td>
                          <td align="right" style="padding:26px 28px 20px;font-size:11px;font-weight:700;letter-spacing:1.2px;color:#64748b;">
                            NEW INQUIRY
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:30px 28px 34px;">
                      <div style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:1.6px;color:#2563eb;">
                        ADA YANG MENCOBA TERHUBUNG
                      </div>
                      <h1 style="margin:0 0 12px;font-size:34px;line-height:38px;letter-spacing:-1.7px;color:#17233c;">
                        Permintaan<br>partnership baru.
                      </h1>
                      <p style="margin:0 0 26px;font-size:14px;line-height:22px;color:#64748b;">
                        Detailnya langsung masuk dari landing page. Balas sebelum momentum hilang.
                      </p>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#ffffff;">
                        <tr>
                          <td width="132" style="padding:14px 16px;border-bottom:1px solid #edf2f7;font-size:12px;color:#7b8798;">Nama</td>
                          <td style="padding:14px 16px;border-bottom:1px solid #edf2f7;font-size:14px;font-weight:800;color:#17233c;">${name}</td>
                        </tr>
                        <tr>
                          <td width="132" style="padding:14px 16px;border-bottom:1px solid #edf2f7;font-size:12px;color:#7b8798;">Email</td>
                          <td style="padding:14px 16px;border-bottom:1px solid #edf2f7;font-size:14px;">
                            <a href="mailto:${email}" style="color:#2563eb;text-decoration:none;">${email}</a>
                          </td>
                        </tr>
                        <tr>
                          <td width="132" style="padding:14px 16px;font-size:12px;color:#7b8798;">Event</td>
                          <td style="padding:14px 16px;font-size:14px;font-weight:800;color:#17233c;">${category}</td>
                        </tr>
                      </table>
                      <div style="margin-top:16px;padding:20px 20px 22px;background:#17233c;border-radius:14px;">
                        <div style="margin-bottom:10px;font-size:10px;font-weight:800;letter-spacing:1.5px;color:#93c5fd;">
                          PESAN
                        </div>
                        <div style="font-size:15px;line-height:24px;color:#f8fafc;">${message}</div>
                      </div>
                      <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:22px;">
                        <tr>
                          <td style="border-radius:999px;background:#2563eb;">
                            <a href="mailto:${email}" style="display:inline-block;padding:13px 22px;font-size:13px;font-weight:800;color:#ffffff;text-decoration:none;">
                              Balas sekarang →
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:18px 12px 4px;font-size:11px;line-height:18px;color:#8791a5;">
                Lokasponsor · sponsor lokal, deal nyata
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
