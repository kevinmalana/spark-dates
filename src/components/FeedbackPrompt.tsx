"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface FeedbackPromptProps {
  eventId: string;
  participantId: string;
  onSubmit?: () => void;
}

export default function FeedbackPrompt({ eventId, participantId, onSubmit }: FeedbackPromptProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!rating) return;
    setSubmitting(true);

    try {
      await supabase.from("feedback").insert([
        {
          event_id: eventId,
          participant_id: participantId,
          rating,
          comment: comment.trim() || null,
        },
      ]);
      setSubmitted(true);
      onSubmit?.();
    } catch {
      // Non-critical
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center">
        <p className="text-emerald-600 font-medium">Thanks for your feedback! 🙏</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
      <h3 className="font-bold text-lg text-gray-900 mb-2">How was the event?</h3>
      <p className="text-gray-500 text-sm mb-4">Your feedback helps organizers improve</p>

      {/* Star rating */}
      <div className="flex justify-center gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => setRating(star)}
            className={`text-3xl transition-all ${
              rating && star <= rating ? "scale-110" : "opacity-30 hover:opacity-60"
            }`}
          >
            ⭐
          </button>
        ))}
      </div>

      {rating && (
        <>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Any additional feedback? (optional)"
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none text-sm mb-3"
            rows={2}
            maxLength={500}
          />
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold py-3 rounded-2xl shadow-lg shadow-rose-200 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Feedback"}
          </button>
        </>
      )}
    </div>
  );
}
