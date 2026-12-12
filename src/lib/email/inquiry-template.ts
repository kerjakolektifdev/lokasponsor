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
  <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#17233c;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;">
            <tr>
              <td style="padding:0 0 20px 0;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>
                      <div style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#1d4ed8;">
                        Lokasponsor
                      </div>
                    </td>
                    <td align="right" style="font-size:12px;color:#64748b;">Landing page inquiry</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="height:6px;background:#2563eb;font-size:0;line-height:0;">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding:32px;">
                      <div style="display:inline-block;padding:6px 10px;background:#eff6ff;border-radius:999px;font-size:12px;font-weight:700;color:#1d4ed8;">
                        INQUIRY BARU
                      </div>
                      <h1 style="margin:18px 0 8px;font-size:24px;line-height:32px;color:#17233c;">
                        Ada permintaan partnership baru
                      </h1>
                      <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#64748b;">
                        Seseorang mengisi form di landing page LokaSponsor.
                      </p>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                        <tr>
                          <td width="140" style="padding:12px 0;border-top:1px solid #e2e8f0;font-size:13px;color:#64748b;">Nama</td>
                          <td style="padding:12px 0;border-top:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#17233c;">${name}</td>
                        </tr>
                        <tr>
                          <td width="140" style="padding:12px 0;border-top:1px solid #e2e8f0;font-size:13px;color:#64748b;">Email</td>
                          <td style="padding:12px 0;border-top:1px solid #e2e8f0;font-size:14px;">
                            <a href="mailto:${email}" style="color:#2563eb;text-decoration:none;">${email}</a>
                          </td>
                        </tr>
                        <tr>
                          <td width="140" style="padding:12px 0;border-top:1px solid #e2e8f0;font-size:13px;color:#64748b;">Kategori event</td>
                          <td style="padding:12px 0;border-top:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#17233c;">${category}</td>
                        </tr>
                      </table>
                      <div style="margin-top:20px;padding:18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                        <div style="margin-bottom:8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#64748b;">
                          Pesan
                        </div>
                        <div style="font-size:14px;line-height:23px;color:#334155;">${message}</div>
                      </div>
                      <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                        <tr>
                          <td style="border-radius:8px;background:#2563eb;">
                            <a href="mailto:${email}" style="display:inline-block;padding:12px 18px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
                              Balas inquiry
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
              <td align="center" style="padding:20px 12px;font-size:12px;line-height:18px;color:#94a3b8;">
                Pesan otomatis dari Lokasponsor<br>
                Sponsor lokal, deal nyata.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
