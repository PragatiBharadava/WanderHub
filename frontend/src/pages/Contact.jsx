// ============================================================
//  WanderHub — Contact Page (Phase 5 + 9)
//  URL     : /contact
//  API     : POST /api/contact
// ============================================================

import { useState } from "react";
import api from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import Icon from "../components/ui/Icons.jsx";

const CHANNELS = [
    { icon: Icon.Mail, title: "Email us", value: "hello@wanderhub.com", sub: "Replies within 24 hours" },
    { icon: Icon.Phone, title: "Call us", value: "+91 98765 43210", sub: "Mon–Sat, 9 AM – 9 PM IST" },
    { icon: Icon.MapPin, title: "Visit us", value: "WanderHub HQ, Bengaluru", sub: "Indiranagar, 560038" },
];

const Contact = () => {
    const toast = useToast();
    const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const onChange = (e) => {
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
        setErrors((er) => ({ ...er, [e.target.name]: "" }));
    };

    const validate = () => {
        const er = {};
        if (!form.name.trim()) er.name = "Name is required";
        if (!form.email.trim()) er.email = "Email is required";
        else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = "Enter a valid email";
        if (!form.message.trim()) er.message = "Tell us a little about your query";
        else if (form.message.trim().length < 10) er.message = "Message must be at least 10 characters";
        setErrors(er);
        return Object.keys(er).length === 0;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setSending(true);
        try {
            const { data } = await api.post("/contact", form);
            toast.success(data.message);
            setSent(true);
            setForm({ name: "", email: "", subject: "", message: "" });
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not send your message");
        } finally {
            setSending(false);
        }
    };

    const inputCls = (hasError) =>
        `w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all
     ${hasError
            ? "border-brand-400 bg-brand-50/40 focus:ring-2 focus:ring-brand-200"
            : "border-line bg-white focus:border-ink focus:ring-2 focus:ring-ink/10"}`;

    return (
        <div className="bg-white text-ink min-h-screen">
            {/* Header */}
            <section className="bg-surface-soft/60 border-b border-line-soft py-14 px-6 text-center">
                <p className="text-brand-600 text-xs font-black uppercase tracking-widest mb-2">Contact</p>
                <h1 className="text-4xl font-extrabold">We'd love to hear from you</h1>
                <p className="text-ink-soft mt-3 max-w-md mx-auto text-sm">
                    Questions, custom trip requests, partnerships — drop us a line.
                </p>
            </section>

            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid lg:grid-cols-5 gap-10">

                {/* ── Channels ──────────────────────────────────────── */}
                <div className="lg:col-span-2 space-y-4">
                    {CHANNELS.map(({ icon: I, title, value, sub }) => (
                        <div key={title}
                            className="flex items-start gap-4 bg-white border border-line-soft rounded-3xl p-5
                         hover:shadow-float transition-shadow animate-fade-up">
                            <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center flex-shrink-0">
                                <I className="w-5 h-5 text-brand-500" />
                            </div>
                            <div>
                                <p className="text-sm font-extrabold text-ink">{title}</p>
                                <p className="text-sm text-ink font-semibold mt-0.5">{value}</p>
                                <p className="text-xs text-ink-faint mt-0.5">{sub}</p>
                            </div>
                        </div>
                    ))}

                    <div className="bg-ink rounded-3xl p-6 text-white animate-fade-up">
                        <p className="font-extrabold mb-1.5 flex items-center gap-2">
                            <Icon.Headset className="w-5 h-5 text-brand-400" />
                            On a trip right now?
                        </p>
                        <p className="text-white/70 text-sm leading-relaxed">
                            Use the 24×7 helpline number in your booking confirmation email —
                            it jumps the queue straight to your trip captain.
                        </p>
                    </div>
                </div>

                {/* ── Form ──────────────────────────────────────────── */}
                <div className="lg:col-span-3">
                    {sent ? (
                        <div className="bg-white border border-line-soft rounded-3xl p-10 text-center animate-zoom-in">
                            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5">
                                <Icon.CheckCircle className="w-9 h-9 text-emerald-500" />
                            </div>
                            <h2 className="text-2xl font-extrabold mb-2">Message sent!</h2>
                            <p className="text-ink-soft text-sm mb-7">
                                Thanks for reaching out — our team will reply within 24 hours.
                            </p>
                            <button onClick={() => setSent(false)}
                                className="px-6 py-3 border border-ink text-ink font-bold rounded-full text-sm
                           hover:bg-surface-soft transition-colors cursor-pointer">
                                Send another message
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={onSubmit} noValidate
                            className="bg-white border border-line-soft rounded-3xl p-6 sm:p-8 space-y-5 animate-fade-up">
                            <div className="grid sm:grid-cols-2 gap-5">
                                <div>
                                    <label htmlFor="ct-name" className="text-xs font-bold text-ink block mb-1.5">Your name</label>
                                    <input id="ct-name" type="text" name="name" value={form.name} onChange={onChange}
                                        placeholder="Aarav Sharma" className={inputCls(errors.name)} />
                                    {errors.name && <p className="text-brand-600 text-xs mt-1.5">{errors.name}</p>}
                                </div>
                                <div>
                                    <label htmlFor="ct-email" className="text-xs font-bold text-ink block mb-1.5">Email</label>
                                    <input id="ct-email" type="email" name="email" value={form.email} onChange={onChange}
                                        placeholder="you@example.com" className={inputCls(errors.email)} />
                                    {errors.email && <p className="text-brand-600 text-xs mt-1.5">{errors.email}</p>}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="ct-subject" className="flex justify-between text-xs font-bold text-ink mb-1.5">
                                    Subject <span className="text-ink-faint font-medium">Optional</span>
                                </label>
                                <input id="ct-subject" type="text" name="subject" value={form.subject} onChange={onChange}
                                    placeholder="Custom trip request, feedback…" className={inputCls(false)} />
                            </div>

                            <div>
                                <label htmlFor="ct-msg" className="text-xs font-bold text-ink block mb-1.5">Message</label>
                                <textarea id="ct-msg" name="message" value={form.message} onChange={onChange}
                                    rows={5} maxLength={2000}
                                    placeholder="Tell us where you dream of going…"
                                    className={`${inputCls(errors.message)} resize-none`} />
                                <div className="flex justify-between mt-1.5">
                                    {errors.message
                                        ? <p className="text-brand-600 text-xs">{errors.message}</p>
                                        : <span />}
                                    <span className="text-xs text-ink-faint tabular-nums">{form.message.length}/2000</span>
                                </div>
                            </div>

                            <button type="submit" disabled={sending}
                                className="flex items-center gap-2 px-8 py-3.5 bg-brand-500 hover:bg-brand-600 text-white
                           font-bold rounded-xl transition-all active:scale-[0.99] disabled:opacity-60
                           cursor-pointer">
                                {sending ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Send className="w-4 h-4" />}
                                {sending ? "Sending…" : "Send message"}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Contact;
