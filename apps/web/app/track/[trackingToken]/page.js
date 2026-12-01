"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "../../../lib/api";
export default function Track() {
  const { trackingToken } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    if (!trackingToken) return undefined;
    let live = true;

    async function load() {
      try {
        const result = await api(`/orders/track/${encodeURIComponent(trackingToken)}`);
        if (!live) return;
        setOrder(result.order);
        setError("");

        if (result.order.paymentStatus !== "PAID") {
          try {
            const payment = await api(`/payments/${result.order._id}/status`, {
              method: "POST",
              body: JSON.stringify({ trackingToken })
            });
            if (live) setPaymentError("");
            if (live && payment.paymentStatus === "PAID") {
              const updated = await api(`/orders/track/${encodeURIComponent(trackingToken)}`);
              if (live) setOrder(updated.order);
            }
          } catch (e) {
            if (live) setPaymentError(e.message);
          }
        }
      } catch (e) {
        if (live) setError(e.message);
      }
    }

    load();
    const timer = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [trackingToken]);

  return <main className="grid min-h-screen place-items-center p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-soft"><p className="text-xs font-black uppercase tracking-widest text-brand">Your order pass</p>{error?<p className="mt-5 text-red-600">{error}</p>:!order?<p className="mt-6 text-slate-500">Loading your order…</p>:<><p className="mt-6 text-7xl font-black">#{String(order.tokenNumber||"—").padStart(2,"0")}</p><h1 className="mt-4 text-2xl font-black">{order.orderStatus.replaceAll("_"," ")}</h1><p className="mt-2 text-slate-500">{order.paymentStatus==="PAID"?"Payment confirmed":"Waiting for payment confirmation"}</p>{paymentError&&<p className="mt-2 text-sm text-red-600">Could not check payment: {paymentError}</p>}<div className="mt-7 space-y-3 text-left">{order.items.map(i=><div key={i._id} className="flex justify-between border-b pb-3"><span>{i.quantity} × {i.name}</span><b>{i.status}</b></div>)}</div></>}</section></main>;
}
