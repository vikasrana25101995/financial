'use client';

import React, { useState } from 'react';
import { MessageSquarePlus, Star, X, CheckCircle2, HeartHandshake, Sparkles } from 'lucide-react';
import { submitFeedback } from '@/lib/db-actions';
import { toast } from 'sonner';

export default function FeedbackWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState('General');
  const [message, setMessage] = useState('');
  const [wouldPay, setWouldPay] = useState(false);
  const [featureRequest, setFeatureRequest] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('Please add a short note or feedback message.');
      return;
    }

    try {
      setSubmitting(true);
      await submitFeedback({
        rating,
        category,
        message: message.trim(),
        would_pay: wouldPay,
        feature_request: featureRequest.trim()
      });
      setSubmitted(true);
      toast.success('Thank you for your valuable feedback!');
      setTimeout(() => {
        setIsOpen(false);
        setSubmitted(false);
        setMessage('');
        setFeatureRequest('');
        setWouldPay(false);
      }, 2000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3.5 py-2.5 bg-primary text-primary-foreground font-semibold text-xs rounded-full shadow-xl hover:scale-105 hover:shadow-primary/25 transition-all"
        title="Share your feedback on MoneyPlan"
        aria-label="Feedback"
      >
        <MessageSquarePlus className="h-4 w-4" />
        <span className="hidden sm:inline">Feedback & Ideas</span>
      </button>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex justify-between items-center border-b border-border pb-3">
              <div className="flex items-center gap-2 text-primary font-bold text-base">
                <HeartHandshake className="h-5 w-5" />
                <span>Help Us Improve MoneyPlan</span>
              </div>
              <button 
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm p-1 rounded-md"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto animate-bounce" />
                <h3 className="text-xl font-bold text-foreground">Feedback Received!</h3>
                <p className="text-sm text-muted-foreground">
                  Your inputs directly shape the next updates of MoneyPlan.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Star Rating */}
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                    How useful is the 6-Week Plan & Affordability check?
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-amber-400 focus:outline-none hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            (hoverRating || rating) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-muted-foreground/30'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-muted-foreground ml-2">
                      {rating === 5 ? 'Loved it!' : rating >= 4 ? 'Very Helpful' : rating >= 3 ? 'Decent' : 'Needs work'}
                    </span>
                  </div>
                </div>

                {/* Feedback Category */}
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">Feedback Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                  >
                    <option value="General">General Experience</option>
                    <option value="Affordability Checker">Affordability Checker ("Can I Afford This?")</option>
                    <option value="6-Week Plan">6-Week Money Plan</option>
                    <option value="Onboarding">Onboarding / Setup</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Bug / Confusion">Confusion or Missing Feature</option>
                  </select>
                </div>

                {/* Free Text Thoughts */}
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    What was helpful? What was confusing or missing?
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us honestly what would make you use this every week..."
                    className="w-full bg-background border border-border rounded-lg p-3 text-sm focus:border-primary outline-none resize-none"
                  />
                </div>

                {/* Would you pay question (Validation Metric) */}
                <div className="p-3 rounded-xl border border-primary/20 bg-primary/5 flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="wouldPayCheck"
                    checked={wouldPay}
                    onChange={(e) => setWouldPay(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <label htmlFor="wouldPayCheck" className="text-xs text-foreground cursor-pointer select-none">
                    <strong>Would you pay $5/month</strong> if MoneyPlan auto-synced your transactions from bank/email notifications and generated updated 6-week advice every Sunday?
                  </label>
                </div>

                {/* Submit Controls */}
                <div className="flex justify-end gap-3 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow"
                  >
                    {submitting ? 'Submitting...' : 'Send Feedback'}
                  </button>
                </div>

              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
}
