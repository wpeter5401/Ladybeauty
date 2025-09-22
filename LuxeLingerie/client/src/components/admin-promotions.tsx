import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AdminPromotions() {
  const [emails, setEmails] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const fetchEmails = async () => {
    setLoading(true);
    // Fetch emails from auth.users using Supabase admin API
    // This requires service role key in a secure environment (not in browser)
    // For demo, just mock
    setEmails(["user1@example.com", "user2@example.com"]);
    setLoading(false);
  };

  const sendPromotions = async () => {
    setLoading(true);
    // Here you would call your backend/email service to send the email
    // For now, just mock it
    setTimeout(() => {
      setSent(true);
      setLoading(false);
    }, 2000);
  };

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h2 className="text-xl font-bold mb-4">Send Promotional Email</h2>
      <Button onClick={fetchEmails} disabled={loading}>Fetch Registered Emails</Button>
      <div className="my-4">
        <strong>Recipients:</strong>
        <ul className="list-disc ml-6">
          {emails.map(email => <li key={email}>{email}</li>)}
        </ul>
      </div>
      <form onSubmit={e => { e.preventDefault(); sendPromotions(); }}>
        <Input placeholder="Subject" value={subject} onChange={e => setSubject(e.target.value)} className="mb-2" />
        <textarea placeholder="Email body" value={body} onChange={e => setBody(e.target.value)} className="w-full mb-2 p-2 border rounded" rows={5} />
        <Button type="submit" disabled={loading || !emails.length}>Send Email</Button>
      </form>
      {sent && <div className="mt-4 text-green-600">Promotional email sent to all users!</div>}
    </div>
  );
} 