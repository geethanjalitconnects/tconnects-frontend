// Freelance Travel (FT) API. Backend: /api/travel/
import api from "../config/api";

const ROOT = "/api/travel/";
const E = (id, action = "") => `${ROOT}engagements/${id}/${action ? `${action}/` : ""}`;
const post = async (url, body = {}) => (await api.post(url, body)).data;

const upload = async (url, file, extra = {}) => {
  const fd = new FormData();
  fd.append("file", file);
  Object.entries(extra).forEach(([k, v]) => v != null && fd.append(k, v));
  return (await api.post(url, fd, { timeout: 120000 })).data;
};

export const travelApi = {
  // public
  options: async () => (await api.get(`${ROOT}options/`)).data,
  searchTrips: async (params = {}) => (await api.get(`${ROOT}trips/`, { params })).data,
  getTrip: async (id) => (await api.get(`${ROOT}trips/${id}/`)).data,

  // traveler profile
  myTraveler: async () => (await api.get(`${ROOT}me/traveler/`)).data.profile,
  saveTraveler: async (payload) => (await api.put(`${ROOT}me/traveler/`, payload)).data.profile,
  uploadProof: async (file) => (await upload(`${ROOT}me/traveler/proof/`, file)).profile,
  submitTraveler: async () => (await post(`${ROOT}me/traveler/submit/`)).profile,

  // trips
  myTrips: async () => (await api.get(`${ROOT}me/trips/`)).data.results || [],
  createTrip: (payload) => post(`${ROOT}me/trips/`, payload),
  closeTrip: (id) => post(`${ROOT}me/trips/${id}/close/`),

  // client profile
  myClient: async () => (await api.get(`${ROOT}me/client/`)).data.profile,
  saveClient: async (payload) => (await api.put(`${ROOT}me/client/`, payload)).data.profile,

  // engagements (bookings)
  listEngagements: async (params = {}) => (await api.get(`${ROOT}engagements/`, { params })).data,
  getEngagement: async (id) => (await api.get(E(id))).data,
  sendRequest: (payload) => post(`${ROOT}engagements/`, payload),
  accept: (id) => post(E(id, "accept")),
  counter: (id, payload) => post(E(id, "counter"), payload),
  decline: (id, reason) => post(E(id, "decline"), { reason }),
  message: (id, body) => post(E(id, "message"), { body }),
  signNda: (id, signed_name) => post(E(id, "nda"), { agree: true, signed_name }),
  checkout: (id) => post(E(id, "checkout")),
  verifyPayment: (id, payload) => post(E(id, "verify-payment"), payload),
  paymentFailed: (id, payload) => post(E(id, "payment-failed"), payload),
  uploadDeliverable: (id, file, note) => upload(E(id, "deliverables"), file, { note }),
  submitWork: (id, note) => post(E(id, "submit"), { note }),
  approve: (id) => post(E(id, "approve")),
  requestChanges: (id, note) => post(E(id, "request-changes"), { note }),
  dispute: (id, reason) => post(E(id, "dispute"), { reason }),
  review: (id, rating, comment) => post(E(id, "review"), { rating, comment }),

  // chat (client <-> traveler, one conversation per booking)
  chats: async (params = {}) => (await api.get(`${ROOT}chats/`, { params })).data,
  chatUnread: async () => (await api.get(`${ROOT}chats/unread/`)).data,
  chatMessages: async (id, after) => (await api.get(E(id, "messages"), { params: after ? { after } : {} })).data,
  chatSend: (id, body) => post(E(id, "messages"), { body }),

  /** Download a private file (deliverable or proof) with the signed-in session, then save it. */
  download: async (url, filename) => {
    const res = await api.get(url, { responseType: "blob", timeout: 120000 });
    const href = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = href;
    a.download = filename || "file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 5000);
  },

  // admin
  admin: {
    summary: async (cfg) => (await api.get(`${ROOT}admin/summary/`, cfg)).data,
    travelers: async (params, cfg) => (await api.get(`${ROOT}admin/travelers/`, { ...cfg, params })).data,
    review: async (id, decision, note, cfg) => (await api.post(`${ROOT}admin/travelers/${id}/review/`, { decision, note }, cfg)).data,
    engagements: async (params, cfg) => (await api.get(`${ROOT}admin/engagements/`, { ...cfg, params })).data,
    engagement: async (id, cfg) => (await api.get(`${ROOT}admin/engagements/${id}/`, cfg)).data,
    resolve: async (id, outcome, note, cfg) => (await api.post(`${ROOT}admin/engagements/${id}/resolve/`, { outcome, note }, cfg)).data,
    payouts: async (params, cfg) => (await api.get(`${ROOT}admin/payouts/`, { ...cfg, params })).data,
    markPaid: async (id, utr, cfg) => (await api.post(`${ROOT}admin/payouts/${id}/paid/`, { utr }, cfg)).data,
  },
};

/** Open Razorpay for an FT escrow payment and verify it. Resolves {status:"paid", engagement} or {status:"dismissed"}. */
export async function payEscrow(engagementId, loadRazorpay) {
  const checkout = await travelApi.checkout(engagementId);
  const ready = await loadRazorpay();
  if (!ready) throw new Error("Could not load the payment window. Check your connection and try again.");
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, v) => { if (!settled) { settled = true; fn(v); } };
    const rzp = new window.Razorpay({
      key: checkout.key_id,
      order_id: checkout.order_id,
      amount: checkout.amount,
      currency: checkout.currency || "INR",
      name: checkout.name || "VConnects FT",
      description: checkout.description,
      prefill: checkout.prefill || {},
      readonly: { email: true },
      theme: { color: "#0891b2" },
      retry: { enabled: true },
      handler: async (r) => {
        try {
          const engagement = await travelApi.verifyPayment(engagementId, {
            razorpay_order_id: r.razorpay_order_id,
            razorpay_payment_id: r.razorpay_payment_id,
            razorpay_signature: r.razorpay_signature,
          });
          done(resolve, { status: "paid", engagement });
        } catch {
          done(reject, new Error("We could not confirm the payment yet. If money was deducted it will be confirmed automatically."));
        }
      },
      modal: { ondismiss: () => done(resolve, { status: "dismissed" }), confirm_close: true },
    });
    rzp.on("payment.failed", (resp) => {
      travelApi.paymentFailed(engagementId, {
        razorpay_order_id: resp?.error?.metadata?.order_id || checkout.order_id,
        description: String(resp?.error?.description || "").slice(0, 500),
      }).catch(() => {});
    });
    rzp.open();
  });
}