import fetch from 'node-fetch';
import { JSDOM } from 'jsdom';

const trackerBlocklist = [
  'google-analytics.com', 'googletagmanager.com', 'doubleclick.net',
  'facebook.net', 'fbcdn.net', 'analytics.yahoo.com', 'scorecardresearch.com'
];

export default async function handler(req, res) {
  const targetUrl = req.query.url;

  if (!targetUrl) {
    return res.status(400).json({ error: 'URL parameter is required.' });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' }
    });
    const html = await response.text();
    const dom = new JSDOM(html, { url: targetUrl });
    const { document } = dom.window;

    document.querySelectorAll('script, img, iframe, link').forEach(el => {
      const srcAttr = el.src || el.href || '';
      if (trackerBlocklist.some(domain => srcAttr.includes(domain))) {
        el.remove();
      }
    });

    const base = document.createElement('base');
    base.href = targetUrl;
    document.head.prepend(base);

    const cleanedHtml = dom.serialize();
    res.status(200).json({ html: cleanedHtml });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch or process the page. The URL may be incorrect or the server may be down.' });
  }
}