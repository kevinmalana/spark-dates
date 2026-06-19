"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { Button, Input, Card, PageSpinner } from "@/components/ui";

interface EventData {
  id: string;
  title: string;
  venue: string;
  event_date: string;
  event_time: string;
  status: string;
}

export default function JoinEvent() {
  const params = useParams();
  const code = (params.code as string).toUpperCase();
  const fileRef = useRef<HTMLInputElement>(null);

  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [participantCount, setParticipantCount] = useState(0);
  const [maxParticipants, setMaxParticipants] = useState(40);
  const [form, setForm] = useState({ name: "", age: "", gender: "", bio: "" });

  useEffect(() => {
    supabase
      .from("events")
      .select("*")
      .eq("join_code", code)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setError("Event not found. Check your code and try again.");
        else {
          setEvent(data);
          setMaxParticipants(data.max_participants);
          // Fetch current participant count
          supabase
            .from("participants")
            .select("*", { count: "exact", head: true })
            .eq("event_id", data.id)
            .then(({ count }) => setParticipantCount(count || 0));
        }
        setLoading(false);
      });

    // Subscribe to new participants for live waiting room count
    supabase
      .from("events")
      .select("id")
      .eq("join_code", code)
      .single()
      .then(({ data }) => {
        if (!data) return;
        supabase
          .channel("join-waiting-room")
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "participants", filter: `event_id=eq.${data.id}` }, () => {
            setParticipantCount((prev) => prev + 1);
          })
          .subscribe();
      });
  }, [code]);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("Photo must be under 5MB"); return; }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    if (event.status === "completed") { setError("This event has already ended."); return; }

    const ageNum = Number(form.age);
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 100) { setError("You must be between 18 and 100."); return; }

    setJoining(true);
    setError("");

    const { data, error: joinError } = await supabase
      .from("participants")
      .insert([{ event_id: event.id, name: form.name.trim(), age: ageNum, gender: form.gender, bio: form.bio.trim() || null }])
      .select()
      .single();

    if (joinError) {
      setError(joinError.code === "23505" ? "Someone with that name already joined. Try a nickname." : joinError.message);
      setJoining(false);
      return;
    }

    if (photoFile && data?.id) {
      try {
        const fd = new FormData();
        fd.append("file", photoFile);
        fd.append("participantId", data.id);
        await fetch("/api/upload", { method: "POST", body: fd });
      } catch { /* non-fatal */ }
    }

    const participantData = { id: data.id, name: form.name, age: form.age, gender: form.gender };
    localStorage.setItem(`sparkdates_participant_${event.id}`, JSON.stringify(participantData));
    localStorage.setItem(`sparkdates_participant_chat`, JSON.stringify({ ...participantData, event_id: event.id }));
    setJoined(true);
  };

  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  if (loading) return <PageSpinner />;

  if (error && !event) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <Card className="text-center max-w-sm">
          <div className="text-5xl mb-4">😕</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Event Not Found</h2>
          <p className="text-gray-500">{error}</p>
        </Card>
      </main>
    );
  }

  if (joined) {
    return (
      <main className="min-h-screen gradient-hero flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 mx-auto mb-6 bg-white rounded-3xl shadow-xl shadow-emerald-200 flex items-center justify-center">
            <span className="text-4xl">🎉</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-3">You&apos;re In!</h1>
          <p className="text-gray-600 mb-2 text-lg">You&apos;ve joined <strong className="text-rose-500">{event?.title}</strong></p>
          <p className="text-gray-400 mb-8">{event?.venue} · {event?.event_date} at {event?.event_time}</p>
          <Link href={`/event/${event?.id}`} className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-4 px-10 rounded-2xl shadow-xl shadow-rose-300 inline-block text-lg">
            Go to Event →
          </Link>
          <div className="mt-8 p-4 bg-white rounded-2xl border border-gray-100">
            <p className="text-gray-500 text-sm">The host will start the event soon. Stay on this page!</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-white rounded-2xl shadow-lg shadow-rose-200 flex items-center justify-center">
            <span className="text-3xl">💘</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{event?.title}</h1>
          <p className="text-gray-500 mt-2">{event?.venue}<br />{event?.event_date} at {event?.event_time}</p>
          {/* Live Waiting Room Count */}
          <div className="mt-3 inline-flex items-center gap-2 bg-white border border-rose-100 rounded-full px-4 py-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-rose-500 font-semibold text-sm">
              {participantCount} of {maxParticipants} seats filled
            </span>
          </div>
        </div>

        <Card>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Photo <span className="text-gray-400 font-normal">(optional)</span></label>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-rose-300 transition-colors overflow-hidden" onClick={() => fileRef.current?.click()}>
                  {photoPreview ? <Image src={photoPreview} alt="Preview" width={64} height={64} className="object-cover w-full h-full" /> : <span className="text-2xl text-gray-300">📷</span>}
                </div>
                <div>
                  <button type="button" onClick={() => fileRef.current?.click()} className="text-rose-500 text-sm font-medium hover:text-rose-600">{photoPreview ? "Change photo" : "Add photo"}</button>
                  <p className="text-gray-400 text-xs mt-0.5">Max 5MB</p>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </div>
            </div>

            <Input label="Your Name" required placeholder="What should we call you?" value={form.name} onChange={(e) => update("name", e.target.value)} />
            <Input label="Age" type="number" required min={18} max={100} placeholder="18+" value={form.age} onChange={(e) => update("age", e.target.value)} />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "male", label: "Male", emoji: "♂" },
                  { value: "female", label: "Female", emoji: "♀" },
                  { value: "non-binary", label: "Non-binary", emoji: "⚪" },
                ].map(({ value, label, emoji }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => update("gender", value)}
                    className={`py-3.5 rounded-2xl text-sm font-semibold transition-all border-2 ${
                      form.gender === value
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-sm shadow-rose-100"
                        : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    <span className="block text-lg mb-0.5">{emoji}</span>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bio <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none shadow-sm" placeholder="Tell people a bit about yourself..." rows={2} maxLength={200} value={form.bio} onChange={(e) => update("bio", e.target.value)} />
            </div>

            {error && <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl"><p className="text-rose-600 text-sm">{error}</p></div>}

            <Button type="submit" loading={joining} size="lg" className="w-full mt-2">
              {joining ? "Joining..." : "Join Event 💘"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
