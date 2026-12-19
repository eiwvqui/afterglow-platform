import Link from "next/link";
import { MessageCircle, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  return <main className="auth-page"><Link className="wordmark auth-brand" href="/">afterglow<span>.</span></Link><section className="auth-card"><div className="auth-mark"><ShieldCheck size={23}/></div><div className="section-kicker">WELCOME TO AFTERGLOW</div><h1>Make room for<br/>better teamwork.</h1><p>Sign in with Discord to create or access your workspace.</p><a className="button primary full disabled-button" aria-disabled="true" title="Configure Discord OAuth before enabling sign-in"><MessageCircle size={18}/> Continue with Discord</a><div className="setup-note"><b>Setup required</b><br/>Discord sign-in becomes available after you configure Supabase and Discord OAuth using the README instructions.</div><Link className="backlink" href="/">← Back to home</Link></section><small className="auth-foot">By continuing, you agree to the platform terms and privacy policy.</small></main>;
}
