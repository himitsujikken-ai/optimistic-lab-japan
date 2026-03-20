const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Price ID mapping - Stripe test mode
const PRICE_MAP = {
  'モンステラ・デリシオーサ': 'price_1TCrbILUev4EPNcIWRPBaI9Q',
  'フィカス・ウンベラータ': 'price_1TCrbLLUev4EPNcI2L7P8Efe',
  'オリーブの木': 'price_1TCrbOLUev4EPNcIeB1FGXTQ',
  'セメントプランター（L）': 'price_1TCrbRLUev4EPNcIFGncvwAm',
  'サンスベリア・ローレンティ': 'price_1TCrbaLUev4EPNcIFWbgHFZm',
  'テラコッタポット（M）': 'price_1TCrc9LUev4EPNcIP7i8nhdD',
  'ソテツ': 'price_1TCrcDLUev4EPNcIp9qgWuVu',
  'ハンギングプランター': 'price_1TCrcKLUev4EPNcIxPgjCFoA',
};

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const line_items = items.map(item => {
      const priceId = PRICE_MAP[item.name];
      if (!priceId) {
        throw new Error(`Unknown product: ${item.name}`);
      }
      return {
        price: priceId,
        quantity: item.qty,
      };
    });

    const origin = req.headers.origin || req.headers.referer || 'https://optimistic-lab-japan.vercel.app';
    const baseUrl = origin.replace(/\/$/, '');

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      mode: 'payment',
      success_url: `${baseUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/#shop`,
      shipping_address_collection: {
        allowed_countries: ['JP'],
      },
      locale: 'ja',
    });

    res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Checkout error:', err.message);
    res.status(500).json({ error: err.message });
  }
};
