const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const Stripe = require('stripe');

admin.initializeApp();
const db = admin.firestore();
const { FieldValue } = admin.firestore;

const STRIPE_SECRET_KEY = defineSecret('STRIPE_SECRET_KEY');
const STRIPE_WEBHOOK_SECRET = defineSecret('STRIPE_WEBHOOK_SECRET');

async function resolveUidByCustomer(customerId) {
  if (!customerId) return null;
  const mapSnap = await db.collection('stripeCustomers').doc(String(customerId)).get();
  if (mapSnap.exists && mapSnap.data().uid) {
    return mapSnap.data().uid;
  }
  const q = await db.collection('users').where('stripeCustomerId', '==', String(customerId)).limit(1).get();
  if (!q.empty) return q.docs[0].id;
  return null;
}

async function updateUserPlan(uid, fields) {
  if (!uid) return;
  await db.collection('users').doc(String(uid)).set(
    {
      ...fields,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

exports.stripeWebhook = onRequest(
  {
    region: 'asia-northeast1',
    secrets: [STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET],
    cors: false,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    const sig = req.headers['stripe-signature'];
    if (!sig) {
      res.status(400).send('Missing stripe-signature');
      return;
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY.value());
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, sig, STRIPE_WEBHOOK_SECRET.value());
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
      return;
    }

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object;
          const uid = session.client_reference_id;
          const customerId = session.customer ? String(session.customer) : null;
          const subscriptionId = session.subscription ? String(session.subscription) : null;

          if (!uid) {
            console.warn('checkout.session.completed without client_reference_id:', session.id);
            break;
          }

          let proUntil = 0;
          let status = 'active';
          if (subscriptionId) {
            const sub = await stripe.subscriptions.retrieve(subscriptionId);
            status = sub.status || 'active';
            if (sub.current_period_end) {
              proUntil = sub.current_period_end * 1000;
            }
          }

          if (customerId) {
            await db.collection('stripeCustomers').doc(customerId).set(
              { uid: String(uid), updatedAt: FieldValue.serverTimestamp() },
              { merge: true }
            );
          }

          await updateUserPlan(uid, {
            plan: 'pro',
            pro: true,
            subscriptionStatus: status,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
            proUntil,
          });
          break;
        }

        case 'customer.subscription.updated': {
          const sub = event.data.object;
          const uid = await resolveUidByCustomer(sub.customer);
          if (!uid) break;

          const status = sub.status || '';
          const isActive = status === 'active' || status === 'trialing';
          const proUntil = sub.current_period_end ? sub.current_period_end * 1000 : 0;

          await updateUserPlan(uid, {
            plan: isActive ? 'pro' : 'free',
            pro: isActive,
            subscriptionStatus: status,
            stripeSubscriptionId: sub.id,
            proUntil: isActive ? proUntil : 0,
          });
          break;
        }

        case 'customer.subscription.deleted': {
          const sub = event.data.object;
          const uid = await resolveUidByCustomer(sub.customer);
          if (!uid) break;

          await updateUserPlan(uid, {
            plan: 'free',
            pro: false,
            subscriptionStatus: 'canceled',
            proUntil: 0,
          });
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object;
          const uid = await resolveUidByCustomer(invoice.customer);
          if (!uid) break;

          await updateUserPlan(uid, {
            subscriptionStatus: 'past_due',
          });
          break;
        }

        default:
          break;
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error('Webhook handler error:', err);
      res.status(500).send('Internal Server Error');
    }
  }
);
