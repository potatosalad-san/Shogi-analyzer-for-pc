/* SENRI Cloudflare Workers Stripe Webhook -> Firebase Firestore REST API (Zero dependencies, Spark plan OK) */

const enc = new TextEncoder();

function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? enc.encode(input) : new Uint8Array(input);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem) {
  const cleaned = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(cleaned);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyStripeSignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(',');
  let timestamp = '';
  const signatures = [];
  for (const part of parts) {
    const [k, v] = part.trim().split('=');
    if (k === 't') timestamp = v;
    else if (k === 'v1' && v) signatures.push(v);
  }
  if (!timestamp || !signatures.length) return false;

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${rawBody}`));
  const expected = toHex(mac);
  return signatures.some(sig => timingSafeEqual(sig, expected));
}

async function getGoogleAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(serviceAccount.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(signingInput));
  const jwt = `${signingInput}.${base64UrlEncode(sig)}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  if (!res.ok) {
    throw new Error(`Google OAuth error: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  return { stringValue: String(v) };
}

function firestoreBase(projectId) {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
}

async function firestoreGet(projectId, token, collection, docId) {
  const url = `${firestoreBase(projectId)}/${collection}/${encodeURIComponent(String(docId))}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore GET error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.fields || null;
}

async function firestorePatch(projectId, token, collection, docId, obj) {
  const keys = Object.keys(obj);
  const mask = keys.map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const url = `${firestoreBase(projectId)}/${collection}/${encodeURIComponent(String(docId))}?${mask}`;
  const fields = {};
  for (const k of keys) fields[k] = toFirestoreValue(obj[k]);

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`Firestore PATCH error: ${res.status} ${await res.text()}`);
}

async function fetchStripeSubscription(secretKey, subscriptionId) {
  if (!secretKey || !subscriptionId) return null;
  const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!res.ok) return null;
  return await res.json();
}

async function resolveUidByCustomer(projectId, token, customerId) {
  if (!customerId) return null;
  const fields = await firestoreGet(projectId, token, 'stripeCustomers', customerId);
  return fields && fields.uid && fields.uid.stringValue ? fields.uid.stringValue : null;
}

export default {
  async fetch(request, env) {
    if (request.method === 'GET') {
      return new Response('SENRI Stripe Webhook is running', { status: 200 });
    }
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const rawBody = await request.text();
    const sig = request.headers.get('stripe-signature');
    const valid = await verifyStripeSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
    if (!valid) {
      return new Response('Invalid signature', { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
    const projectId = serviceAccount.project_id;
    const token = await getGoogleAccessToken(serviceAccount);
    const now = new Date();

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object;
          const uid = session.client_reference_id;
          const customerId = session.customer ? String(session.customer) : null;
          const subscriptionId = session.subscription ? String(session.subscription) : null;
          if (!uid) break;

          let proUntil = 0;
          let status = 'active';
          if (subscriptionId) {
            const sub = await fetchStripeSubscription(env.STRIPE_SECRET_KEY, subscriptionId);
            if (sub) {
              status = sub.status || 'active';
              if (sub.current_period_end) proUntil = sub.current_period_end * 1000;
            }
          }

          if (customerId) {
            await firestorePatch(projectId, token, 'stripeCustomers', customerId, {
              uid: String(uid),
              updatedAt: now,
            });
          }

          await firestorePatch(projectId, token, 'users', uid, {
            plan: 'pro',
            pro: true,
            subscriptionStatus: status,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
            proUntil,
            updatedAt: now,
          });
          break;
        }

        case 'customer.subscription.updated': {
          const sub = event.data.object;
          const uid = await resolveUidByCustomer(projectId, token, sub.customer);
          if (!uid) break;

          const status = sub.status || '';
          const isActive = status === 'active' || status === 'trialing';
          const proUntil = sub.current_period_end ? sub.current_period_end * 1000 : 0;

          await firestorePatch(projectId, token, 'users', uid, {
            plan: isActive ? 'pro' : 'free',
            pro: isActive,
            subscriptionStatus: status,
            stripeSubscriptionId: sub.id,
            proUntil: isActive ? proUntil : 0,
            updatedAt: now,
          });
          break;
        }

        case 'customer.subscription.deleted': {
          const sub = event.data.object;
          const uid = await resolveUidByCustomer(projectId, token, sub.customer);
          if (!uid) break;

          await firestorePatch(projectId, token, 'users', uid, {
            plan: 'free',
            pro: false,
            subscriptionStatus: 'canceled',
            proUntil: 0,
            updatedAt: now,
          });
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object;
          const uid = await resolveUidByCustomer(projectId, token, invoice.customer);
          if (!uid) break;

          await firestorePatch(projectId, token, 'users', uid, {
            subscriptionStatus: 'past_due',
            updatedAt: now,
          });
          break;
        }

        default:
          break;
      }

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      console.error('Webhook error:', err);
      return new Response('Internal Server Error', { status: 500 });
    }
  },
};
