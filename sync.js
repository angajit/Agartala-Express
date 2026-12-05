// OPTIONAL CLOUD SYNC: Paste your Firebase Realtime Database URL below (no trailing slash)
// Example: "https://your-project-default-rtdb.firebaseio.com"
const FIREBASE_DB_URL = "https://console.firebase.google.com/project/agartala-express-test/overview";

const STORAGE_KEY = "agartala_express_state_v1";
const LIMIT_ML = 4435; // Tripura retail possession limit (4.435 L)

const DEFAULT_STATE = {
  dryDay: false,
  shops: [
    { id: "shop_1", name: "Battala Fine Spirits", area: "Battala, Agartala", license: "TR/EX/WT/014", open: true },
    { id: "shop_2", name: "GB Bazar Cellars", area: "GB Bazar, Agartala", license: "TR/EX/WT/029", open: true },
    { id: "shop_3", name: "Kaman Chowmuhani Liquors", area: "Central Agartala", license: "TR/EX/WT/042", open: true }
  ],
  catalog: [
    { id: "p1", shopId: "shop_1", name: "Blenders Pride Reserve", size: "750 ml", ml: 750, price: 980, type: "liquor" },
    { id: "p2", shopId: "shop_1", name: "Royal Stag Deluxe", size: "750 ml", ml: 750, price: 740, type: "liquor" },
    { id: "p3", shopId: "shop_1", name: "Kingfisher Strong", size: "650 ml", ml: 650, price: 170, type: "liquor" },
    { id: "p4", shopId: "shop_1", name: "Old Monk XXX Rum", size: "750 ml", ml: 750, price: 620, type: "liquor" },
    { id: "p5", shopId: "shop_2", name: "Signature Premier", size: "750 ml", ml: 750, price: 1050, type: "liquor" },
    { id: "p6", shopId: "shop_2", name: "Budweiser Magnum", size: "650 ml", ml: 650, price: 210, type: "liquor" },
    { id: "p7", shopId: "shop_2", name: "Smirnoff Vodka", size: "750 ml", ml: 750, price: 920, type: "liquor" },
    { id: "p8", shopId: "shop_3", name: "Antiquity Blue", size: "750 ml", ml: 750, price: 1120, type: "liquor" },
    { id: "p9", shopId: "shop_3", name: "Tuborg Strong", size: "650 ml", ml: 650, price: 165, type: "liquor" },
    { id: "p10", shopId: "shop_3", name: "McDowell's No.1", size: "375 ml", ml: 375, price: 310, type: "liquor" }
  ],
  addons: {
    cups: { name: "Disposable Cups (Pack of 10)", price: 30 },
    chakna: { name: "Roasted Peanut Masala (Chakna)", price: 40 }
  },
  orders: []
};

const channel = ("BroadcastChannel" in window) ? new BroadcastChannel("agartala_sync") : null;

const AppSync = {
  getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
        return structuredClone(DEFAULT_STATE);
      }
      return JSON.parse(raw);
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  },

  async saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (channel) channel.postMessage("updated");
    if (FIREBASE_DB_URL) {
      try {
        await fetch(`${FIREBASE_DB_URL}/state.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state)
        });
      } catch (e) {
        console.error("Cloud sync write error:", e);
      }
    }
  },

  async pullCloud() {
    if (!FIREBASE_DB_URL) return null;
    try {
      const res = await fetch(`${FIREBASE_DB_URL}/state.json`);
      const data = await res.json();
      if (data && data.shops) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.error("Cloud sync read error:", e);
    }
    return null;
  },

  subscribe(callback) {
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) callback(this.getState());
    });
    if (channel) {
      channel.onmessage = () => callback(this.getState());
    }
    if (FIREBASE_DB_URL) {
      this.pullCloud().then((d) => { if (d) callback(d); });
      setInterval(async () => {
        const d = await this.pullCloud();
        if (d) callback(d);
      }, 2500);
    }
  },

  toast(msg) {
    let el = document.getElementById("app-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "app-toast";
      el.style.cssText = "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:12px 20px;border-radius:10px;font-size:13px;font-weight:500;z-index:9999;box-shadow:0 8px 24px rgba(0,0,0,0.2);transition:opacity 0.25s;max-width:90vw;text-align:center;";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = "0"; }, 2600);
  }
};
