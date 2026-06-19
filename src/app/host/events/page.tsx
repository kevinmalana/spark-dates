"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Button, Card, Badge, PageSpinner } from "@/components/ui";

interface Event {
  id: string;
  title: string;
  venue: string;
  event_date: string;
  event_time: string;
  status: string;
  join_code: string;
  max_participants: number;
}

const statusConfig = {
  draft: { label: "⏳ Draft", variant: "amber" as const },
  active: { label: "🟢 Live", variant: "green" as const },
  completed: { label: "✓ Done", variant: "gray" as const },
};

export default function HostEvents() {
  const { user, loading: authLoading, signOut } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [authTimedOut, setAuthTimedOut] = useState(false);

  // Safety net — if auth check takes too long, show login link instead of spinning forever
  useEffect(() => {
    const timer = setTimeout(() => {
      if (authLoading) setAuthTimedOut(true);
    }, 8000);
    return () => clearTimeout(timer);
  }, [authLoading]);

  useEffect(() => {
    if (!authLoading && !user) router.push("/host/login");
  }, [user, authLoading, router]);

  if (authTimedOut) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Taking too long to check your session.</p>
          <a href="/host/login" className="text-rose-500 font-semibold underline">Go to Login</a>
        </div>
      </main>
    );
  }

  useEffect(() => {
    if (!user) return;
    const fetchEvents = async () => {
      try {
        const { data, error } = await supabase
          .from("events")
          .select("*")
          .eq("host_user_id", user.id)
          .order("created_at", { ascending: false });
        if (error) console.error("Failed to fetch events:", error);
        setEvents(data || []);
      } catch (err) {
        console.error("Failed to fetch events:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [user]);

  if (authLoading || loading) return <PageSpinner />;
  if (!user) return null;

  return (
    <main className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">💘</span>
            <span className="font-bold text-gray-900 text-lg">SparkDates</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-gray-400 text-sm hidden sm:block">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={() => { signOut(); router.push("/"); }}>Sign out</Button>
          </div>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Your Events</h1>
            <p className="text-gray-500 mt-1">{events.length} event{events.length !== 1 ? "s" : ""} total</p>
          </div>
          <Link href="/host/create" className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-2.5 px-5 rounded-2xl shadow-sm shadow-rose-200 text-sm inline-block">
            + New Event
          </Link>
        </div>

        {events.length === 0 ? (
          <Card className="text-center p-12">
            <div className="text-5xl mb-4">🎯</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">No events yet</h2>
            <p className="text-gray-500 mb-6">Create your first speed dating event in seconds.</p>
            <Link href="/host/create" className="bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-3 px-8 rounded-2xl shadow-lg shadow-rose-200 inline-block">
              Create Event →
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {events.map((event) => {
              const status = statusConfig[event.status as keyof typeof statusConfig] || statusConfig.draft;
              return (
                <Card key={event.id} className="hover:shadow-md transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={status.variant}>{status.label}</Badge>
                        <span className="text-gray-300">·</span>
                        <span className="text-gray-400 text-sm font-mono">{event.join_code}</span>
                      </div>
                      <h3 className="font-bold text-gray-900 text-lg truncate">{event.title}</h3>
                      <p className="text-gray-500 text-sm mt-0.5">{event.venue} · {event.event_date} at {event.event_time}</p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {event.status === "active" && (
                        <Link href={`/host/live/${event.id}`} className="bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold py-2 px-4 rounded-xl transition-all inline-block">
                          Live →
                        </Link>
                      )}
                      {event.status === "completed" && (
                        <Link href={`/host/results/${event.id}`} className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2 px-4 rounded-xl transition-all inline-block">
                          Results
                        </Link>
                      )}
                      <Link href={`/host/dashboard/${event.id}`} className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2 px-4 rounded-xl transition-all inline-block">
                        Manage
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
