export interface ParsedClientInfo {
  device: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  ip: string;
  location: string;
}

export function parseClientInfo(
  userAgent?: string,
  ipHeader?: string,
): ParsedClientInfo {
  const ua = userAgent || '';

  let deviceType: 'desktop' | 'mobile' | 'tablet' = 'desktop';
  if (/iPad|Tablet|PlayBook/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    deviceType = 'tablet';
  } else if (/Mobile|iPhone|iPod|Android/i.test(ua)) {
    deviceType = 'mobile';
  }

  let device = 'Desktop Device';
  if (/iPhone/i.test(ua)) device = 'iPhone';
  else if (/iPad/i.test(ua)) device = 'iPad';
  else if (/Macintosh|Mac OS X/i.test(ua)) device = 'Mac Desktop';
  else if (/Windows NT/i.test(ua)) device = 'Windows Desktop';
  else if (/Android/i.test(ua)) device = deviceType === 'tablet' ? 'Android Tablet' : 'Android Phone';
  else if (/Linux/i.test(ua)) device = 'Linux Desktop';

  let browser = 'Web Browser';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
  else if (/PostmanRuntime/i.test(ua)) browser = 'Postman Client';
  else if (/curl/i.test(ua)) browser = 'cURL Client';

  const rawIp = ipHeader?.split(',')[0]?.trim() || 'Unknown IP';
  const ip = rawIp.replace(/^::ffff:/, '');

  return {
    device,
    deviceType,
    browser,
    ip,
    location: ip === '127.0.0.1' || ip === '::1' ? 'Localhost' : 'India',
  };
}
