const ALLOWED_ORIGIN = "https://friendcleanglobal.github.io";

const PLANS = {
  monthly: "PLN_a47m8ngl2117roc",
  annual: "PLN_1mbci5xy6ujdnvr"
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    const headers = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    if (origin !== ALLOWED_ORIGIN) {
      return new Response(
        JSON.stringify({ error: "Origin not allowed" }),
        { status: 403, headers }
      );
    }

    const url = new URL(request.url);

    if (request.method !== "POST" || url.pathname !== "/initialize") {
      return new Response(
        JSON.stringify({ error: "Not found" }),
        { status: 404, headers }
      );
    }

    if (!env.PAYSTACK_SECRET_KEY) {
      return new Response(
        JSON.stringify({ error: "Payment configuration missing" }),
        { status: 500, headers }
      );
    }

    try {
      const body = await request.json();
      const email = String(body.email || "").trim();
      const plan = String(body.plan || "").toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return new Response(
          JSON.stringify({ error: "Enter a valid email address" }),
          { status: 400, headers }
        );
      }

      if (!PLANS[plan]) {
        return new Response(
          JSON.stringify({ error: "Invalid subscription plan" }),
          { status: 400, headers }
        );
      }

      const payment = await fetch(
        "https://api.paystack.co/transaction/initialize",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.PAYSTACK_SECRET_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            plan: PLANS[plan],
            callback_url:
              "https://friendcleanglobal.github.io/accountrestore/"
          })
        }
      );

      const result = await payment.json();

      if (!payment.ok || !result.status) {
        return new Response(
          JSON.stringify({ error: "Unable to initialize payment" }),
          { status: 400, headers }
        );
      }

      return new Response(
        JSON.stringify({
          authorization_url: result.data.authorization_url,
          reference: result.data.reference
        }),
        { headers }
      );

    } catch (error) {
      return new Response(
        JSON.stringify({ error: "Payment request failed" }),
        { status: 500, headers }
      );
    }
  }
};
